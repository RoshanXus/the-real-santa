import { Duration, Stack } from 'aws-cdk-lib';
import { defineBackend } from '@aws-amplify/backend';
import { Rule, RuleTargetInput, Schedule } from 'aws-cdk-lib/aws-events';
import { LambdaFunction } from 'aws-cdk-lib/aws-events-targets';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { FunctionUrlAuthType } from 'aws-cdk-lib/aws-lambda';
import { Secret } from 'aws-cdk-lib/aws-secretsmanager';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { courierBridge } from './functions/courier-bridge/resource';
import { courierMock } from './functions/courier-mock/resource';
import { giftScout } from './functions/gift-scout/resource';

// Cognito for sign-up/login, DynamoDB (via AppSync) so your stuff follows you to any device,
// S3 for gift photos, and two Lambda functions for the courier: our bridge, and a stand-in courier company.
const backend = defineBackend({ auth, data, storage, courierBridge, courierMock, giftScout });

const bridge = backend.courierBridge.resources.lambda;
const mock = backend.courierMock.resources.lambda;

// The courier and our bridge sign every message with a shared secret. Secrets Manager generates it once and keeps it
// across deploys (so parcels in transit during a deploy keep reporting); nobody sees it, and it's never in the repo.
// It lives with the courier's function, the stack the bridge already depends on.
const secret = new Secret(Stack.of(mock), 'CourierSecret', {
  description: 'Signs messages between the courier and the courier bridge',
  generateSecretString: { passwordLength: 48, excludePunctuation: true },
});
for (const [fn, lambda] of [[backend.courierBridge, bridge], [backend.courierMock, mock]] as const) {
  fn.addEnvironment('COURIER_SECRET_ARN', secret.secretArn);
  secret.grantRead(lambda);
}

// The bridge's URL is the webhook the courier reports to (signed, so it can be public).
bridge.addFunctionUrl({ authType: FunctionUrlAuthType.NONE });
bridge.addToRolePolicy(new PolicyStatement({ actions: ['lambda:GetFunctionUrlConfig'], resources: ['*'] })); // to tell the courier where to report
// The bridge books by invoking the courier, and passes on the demo's driver reports (the courier has no public URL).
backend.courierBridge.addEnvironment('MOCK_FN', mock.functionName);
mock.grantInvoke(bridge);

// Every 5 minutes the bridge books any swap whose payments are in but whose booking didn't go through, so a failed
// booking is retried even when both people have closed the app.
new Rule(Stack.of(bridge), 'CourierBookingSweep', {
  schedule: Schedule.rate(Duration.minutes(5)),
  targets: [new LambdaFunction(bridge, { event: RuleTargetInput.fromObject({ sweep: true }) })],
});

// Photo → listing calls Amazon Nova on Bedrock, with web grounding (a system tool, US regions only) for live prices.
// Nova 2 Lite runs through the US cross-region inference profile, so it may run in any of its US regions.
backend.giftScout.resources.lambda.addToRolePolicy(new PolicyStatement({
  actions: ['bedrock:InvokeModel'],
  resources: [
    'arn:aws:bedrock:us-*::foundation-model/amazon.nova-2-lite-v1:0',
    `arn:aws:bedrock:us-*:${Stack.of(backend.giftScout.resources.lambda).account}:inference-profile/us.amazon.nova-2-lite-v1:0`,
  ],
}));
// The web grounding system tool (its exact resource name isn't published per region, so any).
backend.giftScout.resources.lambda.addToRolePolicy(new PolicyStatement({ actions: ['bedrock:InvokeTool'], resources: ['*'] }));
// Until Bedrock is allowed on this account, Amazon Rekognition names the gift in the photo instead.
backend.giftScout.resources.lambda.addToRolePolicy(new PolicyStatement({ actions: ['rekognition:DetectLabels', 'rekognition:DetectText', 'textract:DetectDocumentText'], resources: ['*'] }));
