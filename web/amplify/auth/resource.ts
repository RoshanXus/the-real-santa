import { defineAuth, secret } from '@aws-amplify/backend';
import { body, subject } from './email';

// Email + password, confirmed with a 6-digit code Cognito emails out, plus "Continue with Google".
// shortcut: Cognito's built-in email sender (about 50 emails a day); move to Amazon SES before real launch.
// Google client ID/secret live in Amplify secrets: `npx ampx sandbox secret set GOOGLE_CLIENT_ID` (and _SECRET).
// The Google client's redirect URI must be https://<oauth.domain from amplify_outputs.json>/oauth2/idpresponse.
// Both the local dev server and the hosted site (Amplify Hosting app d36xtlg4z8wfey, branch main) may sign in.
// AWS_BRANCH is set only in the Amplify Hosting build, so the production pool never accepts a localhost callback.
const live = 'https://main.d36xtlg4z8wfey.amplifyapp.com/';
const urls = process.env.AWS_BRANCH ? [live] : ['http://localhost:5173/', live];

export const auth = defineAuth({
  loginWith: {
    // The code email: branded HTML (see ./email.ts). Cognito puts the code where {####} is.
    email: { verificationEmailStyle: 'CODE', verificationEmailSubject: subject, verificationEmailBody: (createCode) => body(createCode()) },
    externalProviders: {
      google: {
        clientId: secret('GOOGLE_CLIENT_ID'),
        clientSecret: secret('GOOGLE_CLIENT_SECRET'),
        scopes: ['email', 'profile'],
        attributeMapping: { email: 'email', fullname: 'name' },
      },
      callbackUrls: urls,
      logoutUrls: urls,
    },
  },
});
