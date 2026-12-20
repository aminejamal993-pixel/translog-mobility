# TransLog

TransLog is a mobile logistics and mobility app built with Expo and React Native. It brings client bookings, driver trip management, live trip updates, and operations tools into one application.

## What it includes

- **Client experience:** create and review transport or moving bookings, follow booking status, and chat about a booking.
- **Driver experience:** review assigned work, manage fleet details and earnings, and share a live location for an active booking.
- **Operations experience:** view operational, finance, and support screens for staff roles.
- **Authentication:** email registration, sign-in, email confirmation, and password recovery through Supabase Auth.
- **Cross-platform app:** Expo Router navigation for Android, iOS, and web.

The interface is currently written primarily in French. The route preview is schematic; external navigation opens Google Maps.

## Tech stack

- Expo SDK 58, React Native 0.88, and React 19
- Expo Router
- Supabase Auth, Postgres, and Realtime
- TypeScript

## Requirements

- Node.js and npm
- An Expo-supported Android or iOS device/simulator, or a browser for web development
- A Supabase project for authentication and cloud data

## Run locally

1. Clone this repository and install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file from the example:

   ```bash
   cp .env.example .env.local
   ```

   On Windows PowerShell, use `Copy-Item .env.example .env.local`.

3. Set the public Supabase project URL and publishable key in `.env.local`:

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   ```

   Never put a Supabase service-role key or database password in an `EXPO_PUBLIC_` variable.

4. Apply the SQL migrations in `supabase/migrations/` to your Supabase project, in filename order. Configure email confirmation and the app recovery redirect described in [AUTH_GPS.md](AUTH_GPS.md).

5. Start the app:

   ```bash
   npm start
   ```

   Use the Expo terminal shortcuts or run `npm run android`, `npm run ios`, or `npm run web`.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm start` | Start Expo development server |
| `npm run android` | Start with Android target |
| `npm run ios` | Start with iOS target |
| `npm run web` | Start the web app |
| `npm run lint` | Run Expo lint |
| `npm run typecheck` | Check TypeScript types |

## GPS and account setup

Driver location sharing requires foreground location permission. It updates the active booking periodically and stops when sharing is stopped, the screen loses focus, or the app goes into the background. See [AUTH_GPS.md](AUTH_GPS.md) for GPS behavior and Supabase email/recovery configuration.

Staff roles should only be assigned by an authorized administrator after verifying the account. New accounts register as clients or drivers.

## Project layout

```text
src/app/             Expo Router screens and layouts
src/components/      Shared interface components
src/hooks/           App hooks, including driver location tracking
src/lib/             Supabase client and synchronization
src/store/           App state and seed data
src/types/           App and Supabase types
src/utils/           Calculations and alert helpers
supabase/migrations/ Database schema, policies, and seed setup
```

## Security

Keep `.env.local` private. Only the Supabase URL and publishable key belong in the client app; database access must be protected with the project’s Row Level Security policies. Review and apply the migrations to the intended Supabase project before using real accounts or data.

## License

See [LICENSE](LICENSE).
