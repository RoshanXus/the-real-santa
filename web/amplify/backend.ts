import { randomBytes } from 'node:crypto';
import { defineBackend } from '@aws-amplify/backend';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { FunctionUrlAuthType, HttpMethod } from 'aws-cdk-lib/aws-lambda';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { courierBridge } from './functions/courier-bridge/resource';
import { courierMock } from './functions/courier-mock/resource';

// Cognito for sign-up/login, DynamoDB (via AppSync) so your stuff follows you to any device,
// S3 for gift photos, and two Lambda functions for the courier: our bridge, and a stand-in courier company.
const backend = defineBackend({ auth, data, storage, courierBridge, courierMock });

// The courier and our bridge sign every message with a shared secret. A fresh one each deploy, never in the repo.
const secret = randomBytes(24).toString('hex');
backend.courierBridge.addEnvironment('COURIER_SECRET', secret);
backend.courierMock.addEnvironment('COURIER_SECRET', secret);

const bridge = backend.courierBridge.resources.lambda;
const mock = backend.courierMock.resources.lambda;
// The bridge's URL is the webhook the courier reports to (signed, so it can be public).
bridge.addFunctionUrl({ authType: FunctionUrlAuthType.NONE });
bridge.addToRolePolicy(new PolicyStatement({ actions: ['lambda:GetFunctionUrlConfig'], resources: ['*'] })); // to tell the courier where to report
// The bridge books by invoking the courier.
backend.courierBridge.addEnvironment('MOCK_FN', mock.functionName);
mock.grantInvoke(bridge);
// The courier's URL is the driver's app (a missed pickup, a parcel refused at the door). The web app calls it in the demo.
const driverApp = mock.addFunctionUrl({
  authType: FunctionUrlAuthType.NONE,
  cors: { allowedOrigins: ['*'], allowedMethods: [HttpMethod.POST], allowedHeaders: ['content-type'] },
});
backend.addOutput({ custom: { courierDriverUrl: driverApp.url } });
