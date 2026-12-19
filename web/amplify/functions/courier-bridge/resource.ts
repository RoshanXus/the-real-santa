import { defineFunction } from '@aws-amplify/backend';

// Our side of the courier integration: books pickups (from the app, through AppSync) and receives the courier's
// status updates (a signed webhook on its own function URL), writing them to the request so both people see them live.
export const courierBridge = defineFunction({
  name: 'courier-bridge',
  entry: './handler.ts',
  timeoutSeconds: 30,
  resourceGroupName: 'data',
});
