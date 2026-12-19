import { defineFunction } from '@aws-amplify/backend';

// A stand-in for the courier company, so the integration can be shown end to end without a real courier account.
// It accepts a booking, then reports each parcel's progress to our webhook, signed, the way a courier would.
export const courierMock = defineFunction({
  name: 'courier-mock',
  entry: './handler.ts',
  timeoutSeconds: 300, // one booking's whole journey runs in a single invocation (about two minutes in the demo)
});
