# GPS and authentication

## Device GPS

Sign in as a driver, open an assigned prestation and tap **Activer le GPS**.
Allow foreground location access. The app shares device coordinates with the
booking in Supabase at most once every ten seconds. Sharing stops when the
screen loses focus, the app goes into the background, or the driver stops it.
The navigation button opens Google Maps. The in-app drawing is a schematic.

## Supabase Auth

In the Supabase dashboard, enable email confirmations under Authentication
providers. Add the app callback URL to Authentication URL Configuration
redirect URLs. For an installed build this is `translog://auth/recovery`.
For web, add the deployed site's `/auth/recovery` URL. Expo Go development
URLs can change between sessions. Use a development build for stable links.

Configure a production SMTP provider for reliable confirmation and recovery
emails. Enable leaked-password protection if your Supabase plan supports it.
The app uses the publishable key from `.env.local`. Never put a service-role
key or database password in an Expo public environment variable.

New users can register as clients or drivers. An authorized administrator
assigns admin and logistics roles in `app_users`. Verify a user's identity
before granting staff access.

## Verification

Test on a physical device with two accounts. Start sharing from the driver's
assigned booking and check that the client sees the updated position. Verify
email confirmation and password recovery using the configured redirect URL.
