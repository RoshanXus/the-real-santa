import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';

// Cognito for sign-up/login, DynamoDB (via AppSync) so your stuff follows you to any device,
// S3 for gift photos.
defineBackend({ auth, data, storage });
