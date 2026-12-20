import { Duration, Stack } from 'aws-cdk-lib';
import { defineBackend } from '@aws-amplify/backend';
import { Rule, RuleTargetInput, Schedule } from 'aws-cdk-lib/aws-events';
import { LambdaFunction } from 'aws-cdk-lib/aws-events-targets';
import { Alarm, ComparisonOperator, TreatMissingData, type IMetric } from 'aws-cdk-lib/aws-cloudwatch';
import { SnsAction } from 'aws-cdk-lib/aws-cloudwatch-actions';
import { Topic } from 'aws-cdk-lib/aws-sns';
import { EmailSubscription } from 'aws-cdk-lib/aws-sns-subscriptions';
import { SqsDestination } from 'aws-cdk-lib/aws-lambda-destinations';
import { Queue } from 'aws-cdk-lib/aws-sqs';
import { CfnStage, HttpApi, HttpMethod } from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { StringParameter } from 'aws-cdk-lib/aws-ssm';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { Secret } from 'aws-cdk-lib/aws-secretsmanager';
import { EmailIdentity, Identity } from 'aws-cdk-lib/aws-ses';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { courierBridge } from './functions/courier-bridge/resource';
import { courierMock } from './functions/courier-mock/resource';
import { giftScout } from './functions/gift-scout/resource';
import { santaHelp } from './functions/santa-help/resource';

// Cognito for sign-up/login, DynamoDB (via AppSync) so your stuff follows you to any device,
// S3 for gift photos, and two Lambda functions for the courier: our bridge, and a stand-in courier company.
const backend = defineBackend({ auth, data, storage, courierBridge, courierMock, giftScout, santaHelp });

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

// The courier reports each parcel step to an API Gateway HTTP API (POST /courier), which hands it to the bridge.
// Reports are signed, so the endpoint can be public; API Gateway rate-limits it so nobody can flood the bridge.
const courierApi = new HttpApi(Stack.of(bridge), 'CourierWebhookApi', { description: 'The courier reports parcel steps here (signed)' });
courierApi.addRoutes({ path: '/courier', methods: [HttpMethod.POST], integration: new HttpLambdaIntegration('CourierWebhook', bridge) });
(courierApi.defaultStage!.node.defaultChild as CfnStage).defaultRouteSettings = { throttlingRateLimit: 10, throttlingBurstLimit: 20 };
// The bridge gives the courier this address when it books. It's in Parameter Store under a name fixed here, since
// the bridge can't refer to the API directly (the API already refers to the bridge).
const webhookParam = `/real-santa/${Stack.of(bridge).stackName}/courier-webhook`;
new StringParameter(Stack.of(bridge), 'CourierWebhookUrl', { parameterName: webhookParam, simpleName: false, stringValue: `${courierApi.apiEndpoint}/courier` });
backend.courierBridge.addEnvironment('WEBHOOK_PARAM', webhookParam);
bridge.addToRolePolicy(new PolicyStatement({
  actions: ['ssm:GetParameter'],
  resources: [`arn:aws:ssm:${Stack.of(bridge).region}:${Stack.of(bridge).account}:parameter/real-santa/*`],
}));
// The bridge books by invoking the courier, and passes on the demo's driver reports (the courier has no public URL).
backend.courierBridge.addEnvironment('MOCK_FN', mock.functionName);
mock.grantInvoke(bridge);

// Every 5 minutes the bridge books any swap whose payments are in but whose booking didn't go through, so a failed
// booking is retried even when both people have closed the app.
// A sweep that keeps failing (after Lambda's retry) or that EventBridge couldn't deliver lands in a dead-letter queue
// instead of vanishing. Only the sweep calls the bridge asynchronously, so this catches nothing else.
const sweepDlq = new Queue(Stack.of(bridge), 'CourierSweepDLQ', { retentionPeriod: Duration.days(4) });
bridge.configureAsyncInvoke({ retryAttempts: 1, onFailure: new SqsDestination(sweepDlq) });
new Rule(Stack.of(bridge), 'CourierBookingSweep', {
  schedule: Schedule.rate(Duration.minutes(5)),
  targets: [new LambdaFunction(bridge, { event: RuleTargetInput.fromObject({ sweep: true }), deadLetterQueue: sweepDlq, retryAttempts: 2 })],
});

// Alarms, so a broken swap server, photo lookup, help chat or courier webhook reaches the team instead of a user.
// Each one posts to an SNS topic; set ALERT_EMAIL in the Amplify build's environment to get them by email
// (AWS sends a confirmation link first). The address stays out of the repo.
const ops = backend.createStack('monitoring');
const alerts = new Topic(ops, 'Alerts', { displayName: 'The Real Santa alerts' });
if (process.env.ALERT_EMAIL) alerts.addSubscription(new EmailSubscription(process.env.ALERT_EMAIL));
const alarm = (id: string, metric: IMetric, threshold: number, what: string) => new Alarm(ops, id, {
  metric, threshold, evaluationPeriods: 1, comparisonOperator: ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
  treatMissingData: TreatMissingData.NOT_BREACHING, alarmDescription: what,
}).addAlarmAction(new SnsAction(alerts));
const fiveMin = { period: Duration.minutes(5) };
alarm('CourierBridgeErrors', bridge.metricErrors(fiveMin), 3, 'Swap server: 3 or more failed runs in 5 minutes');
alarm('GiftScoutErrors', backend.giftScout.resources.lambda.metricErrors(fiveMin), 3, 'Photo lookup: 3 or more failed runs in 5 minutes');
alarm('SantaHelpErrors', backend.santaHelp.resources.lambda.metricErrors(fiveMin), 3, 'Chat with Santa: 3 or more failed runs in 5 minutes');
alarm('CourierWebhook5xx', courierApi.metricServerError(fiveMin), 3, 'Courier webhook: 3 or more server errors in 5 minutes');
alarm('SweepDeadLetters', sweepDlq.metricApproximateNumberOfMessagesVisible(fiveMin), 1, 'A booking sweep failed for good: see the dead-letter queue');

// Photo → listing calls Amazon Nova on Bedrock, with web grounding (a system tool, US regions only) for live prices.
// Nova 2 Lite runs through the US cross-region inference profile, so it may run in any of its US regions.
backend.giftScout.resources.lambda.addToRolePolicy(new PolicyStatement({
  actions: ['bedrock:InvokeModel'],
  resources: [
    'arn:aws:bedrock:us-*::foundation-model/amazon.nova-2-lite-v1:0',
    `arn:aws:bedrock:us-*:${Stack.of(backend.giftScout.resources.lambda).account}:inference-profile/us.amazon.nova-2-lite-v1:0`,
  ],
}));
// The web grounding system tool: AWS publishes no resource name to scope it to, so any.
backend.giftScout.resources.lambda.addToRolePolicy(new PolicyStatement({ actions: ['bedrock:InvokeTool'], resources: ['*'] }));
// Until Bedrock is allowed on this account, Amazon Rekognition names the gift in the photo instead, and checks every
// photo is safe to show. Rekognition and Textract's image calls have no resource to scope a policy to.
backend.giftScout.resources.lambda.addToRolePolicy(new PolicyStatement({ actions: ['rekognition:DetectLabels', 'rekognition:DetectText', 'rekognition:DetectModerationLabels', 'textract:DetectDocumentText'], resources: ['*'] }));

// The bridge checks each packing photo against the listing photo with Amazon Rekognition, reading both from S3.
backend.courierBridge.addEnvironment('PHOTO_BUCKET', backend.storage.resources.bucket.bucketName);
backend.storage.resources.bucket.grantRead(bridge, 'gifts/*');
bridge.addToRolePolicy(new PolicyStatement({ actions: ['rekognition:DetectLabels', 'rekognition:DetectText'], resources: ['*'] }));

// Swap updates by email through Amazon SES: a new request, an offer, an agreed swap, a delivery, a problem. Addresses
// are looked up in Cognito when sending. The sender is ALERT_EMAIL (kept out of the repo); its SES identity belongs to
// the live branch's build (sandboxes share the account, and an identity can exist only once).
const mailFrom = process.env.ALERT_EMAIL;
if (mailFrom) {
  if (process.env.AWS_BRANCH) new EmailIdentity(Stack.of(bridge), 'SwapMailSender', { identity: Identity.email(mailFrom) });
  backend.courierBridge.addEnvironment('MAIL_FROM', mailFrom);
}
backend.courierBridge.addEnvironment('USER_POOL_ID', backend.auth.resources.userPool.userPoolId);
bridge.addToRolePolicy(new PolicyStatement({ actions: ['ses:SendEmail'], resources: ['*'] }));
bridge.addToRolePolicy(new PolicyStatement({ actions: ['cognito-idp:AdminGetUser'], resources: [backend.auth.resources.userPool.userPoolArn] }));

// "Ask Santa" writes its answers with Amazon Nova 2 Lite (same model and regions as the photo lookup).
backend.santaHelp.resources.lambda.addToRolePolicy(new PolicyStatement({
  actions: ['bedrock:InvokeModel'],
  resources: [
    'arn:aws:bedrock:us-*::foundation-model/amazon.nova-2-lite-v1:0',
    `arn:aws:bedrock:us-*:${Stack.of(backend.santaHelp.resources.lambda).account}:inference-profile/us.amazon.nova-2-lite-v1:0`,
  ],
}));
