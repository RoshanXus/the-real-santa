import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';

// Cognito for sign-up/login, DynamoDB (via AppSync) so your stuff follows you to any device.
defineBackend({ auth, data });
