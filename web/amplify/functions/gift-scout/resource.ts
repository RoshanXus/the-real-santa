import { defineFunction } from '@aws-amplify/backend';

// Photo → listing. Amazon Bedrock (Amazon Nova) reads the gift in the photo, then searches the web for what it sells
// for in India and how much it weighs, so the List a gift form fills itself in.
export const giftScout = defineFunction({
  name: 'gift-scout',
  entry: './handler.ts',
  timeoutSeconds: 30, // AppSync waits at most 30 s for a resolver
  memoryMB: 512,
  resourceGroupName: 'data',
});
