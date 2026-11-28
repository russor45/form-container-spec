========================
CODE SNIPPETS
========================
TITLE: Using the useUserSession Vue Composable
DESCRIPTION: Example of how to implement user session management in a Vue component, including login status checking and logout functionality.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_2

LANGUAGE: vue
CODE:

```
<script setup>
const { loggedIn, user, session, fetch, clear, openInPopup } = useUserSession()
</script>

<template>
  <div v-if="loggedIn">
    <h1>Welcome {{ user.login }}!</h1>
    <p>Logged in since {{ session.loggedInAt }}</p>
    <button @click="clear">Logout</button>
  </div>
  <div v-else>
    <h1>Not logged in</h1>
    <a href="/auth/github">Login with GitHub</a>
    <!-- or open the OAuth route in a popup -->
    <button @click="openInPopup('/auth/github')">Login with GitHub</button>
  </div>
</template>
```

---

TITLE: Session Management Server Utils
DESCRIPTION: Examples of server-side session management functions for setting, getting, requiring, and clearing user sessions.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_4

LANGUAGE: typescript
CODE:

```
// Set a user session, note that this data is encrypted in the cookie but can be decrypted with an API call
// Only store the data that allow you to recognize a user, but do not store sensitive data
// Merges new data with existing data using unjs/defu library
await setUserSession(event, {
  // User data
  user: {
    login: 'atinux'
  },
  // Private data accessible only on server/ routes
  secure: {
    apiToken: '1234567890'
  },
  // Any extra fields for the session data
  loggedInAt: new Date()
})

// Replace a user session. Same behaviour as setUserSession, except it does not merge data with existing data
await replaceUserSession(event, data)

// Get the current user session
const session = await getUserSession(event)

// Clear the current user session
await clearUserSession(event)

// Require a user session (send back 401 if no `user` key in session)
const session = await requireUserSession(event)
```

---

TITLE: Setting Up Environment Variables for Auth
DESCRIPTION: Configuration of the required session password in the .env file for securing authentication cookies.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_1

LANGUAGE: bash
CODE:

```
# .env
NUXT_SESSION_PASSWORD=password-with-at-least-32-characters
```

---

TITLE: Installing Nuxt Auth Utils with NPX
DESCRIPTION: Command to add the auth-utils module to your Nuxt project using the Nuxt CLI.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_0

LANGUAGE: bash
CODE:

```
npx nuxi@latest module add auth-utils
```

---

TITLE: Password Hashing and Verification
DESCRIPTION: Example of using the password hashing utilities to securely hash and verify user passwords using scrypt.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_8

LANGUAGE: typescript
CODE:

```
const hashedPassword = await hashPassword('user_password')

if (await verifyPassword(hashedPassword, 'user_password')) {
  // Password is valid
}
```

---

TITLE: OAuth Configuration in Nuxt Config
DESCRIPTION: Configuration example for OAuth providers in nuxt.config.ts, showing how to set client ID and secret.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_6

LANGUAGE: typescript
CODE:

```
export default defineNuxtConfig({
  runtimeConfig: {
    oauth: {
      // provider in lowercase (github, google, etc.)
      <provider>: {
        clientId: '...',
        clientSecret: '...'
      }
    }
  }
})
```

---

TITLE: Implementing GitHub OAuth Handler
DESCRIPTION: Example of creating a GitHub OAuth handler using the defineOAuthGitHubEventHandler utility to handle authentication flow and session management.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_7

LANGUAGE: typescript
CODE:

```
export default defineOAuthGitHubEventHandler({
  config: {
    emailRequired: true
  },
  async onSuccess(event, { user, tokens }) {
    await setUserSession(event, {
      user: {
        githubId: user.id
      }
    })
    return sendRedirect(event, '/')
  },
  // Optional, will return a json error and 401 status code by default
  onError(event, error) {
    console.error('GitHub OAuth error:', error)
    return sendRedirect(event, '/')
  },
})
```

---

TITLE: Defining User Session Types with TypeScript
DESCRIPTION: Example of type declaration file to augment UserSession types with custom fields for type-safe session handling.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_5

LANGUAGE: typescript
CODE:

```
// auth.d.ts
declare module '#auth-utils' {
  interface User {
    // Add your own fields
  }

  interface UserSession {
    // Add your own fields
  }

  interface SecureSessionData {
    // Add your own fields
  }
}

export {}
```

---

TITLE: TypeScript Definition for UserSessionComposable
DESCRIPTION: Interface showing the TypeScript types for the useUserSession composable, including the available properties and methods.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_3

LANGUAGE: typescript
CODE:

```
interface UserSessionComposable {
  /**
   * Computed indicating if the auth session is ready
   */
  ready: ComputedRef<boolean>
  /**
   * Computed indicating if the user is logged in.
   */
  loggedIn: ComputedRef<boolean>
  /**
   * The user object if logged in, null otherwise.
   */
  user: ComputedRef<User | null>
  /**
   * The session object.
   */
  session: Ref<UserSession>
  /**
   * Fetch the user session from the server.
   */
  fetch: () => Promise<void>
  /**
   * Clear the user session and remove the session cookie.
   */
  clear: () => Promise<void>
  /**
   * Open the OAuth route in a popup that auto-closes when successful.
   */
  openInPopup: (route: string, size?: { width?: number, height?: number }) => void
}
```

---

TITLE: Using AuthState Component with Simple Login/Logout Button in Vue
DESCRIPTION: This snippet demonstrates how to implement a basic login/logout button in a header using the AuthState component. It conditionally displays either a logout button or login link based on the user's authentication status.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_21

LANGUAGE: vue
CODE:

```
<template>
  <header>
    <AuthState v-slot="{ loggedIn, clear }">
      <button v-if="loggedIn" @click="clear">Logout</button>
      <NuxtLink v-else to="/login">Login</NuxtLink>
    </AuthState>
  </header>
</template>
```

---

TITLE: Server-Side Rendering Authentication Example
DESCRIPTION: Example of making authenticated requests during server-side rendering using useRequestFetch and useFetch.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_20

LANGUAGE: vue
CODE:

```
<script setup lang="ts">
// When using useAsyncData
const { data } = await useAsyncData('team', () => useRequestFetch()('/api/protected-endpoint'))

// useFetch will automatically use useRequestFetch during SSR
const { data } = await useFetch('/api/protected-endpoint')
</script>
```

---

TITLE: Configuring Session Options in Nuxt Config
DESCRIPTION: This code shows how to configure session options for nuxt-auth-utils in the nuxt.config.ts file. In this example, the session maxAge is set to one week (in seconds).

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_26

LANGUAGE: ts
CODE:

```
export default defineNuxtConfig({
  modules: ['nuxt-auth-utils'],
  runtimeConfig: {
    session: {
      maxAge: 60 * 60 * 24 * 7 // 1 week
    }
  }
})
```

---

TITLE: Setting User Session with Custom Configuration
DESCRIPTION: This snippet demonstrates how to use the setUserSession function with a custom session configuration, overriding the default options. The example sets a custom maxAge of one week.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_27

LANGUAGE: ts
CODE:

```
await setUserSession(event, { ... } , {
  maxAge: 60 * 60 * 24 * 7 // 1 week
})
```

---

TITLE: Implementing WebAuthn Authentication Handler
DESCRIPTION: Server-side implementation of WebAuthn authentication process. Handles credential verification and user session management.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_16

LANGUAGE: typescript
CODE:

```
// server/api/webauthn/authenticate.post.ts
export default defineWebAuthnAuthenticateEventHandler({
  // Optionally, we can prefetch the credentials if the user gives their userName during login
  async allowCredentials(event, userName) {
    const credentials = await useDatabase().sql`...`
    // If no credentials are found, the authentication cannot be completed
    if (!credentials.length)
      throw createError({ statusCode: 400, message: 'User not found' })

    // If user is found, only allow credentials that are registered
    // The browser will automatically try to use the credential that it knows about
    // Skipping the step for the user to select a credential for a better user experience
    return credentials
    // example: [{ id: '...' }]
  },
  async getCredential(event, credentialId) {
    // Look for the credential in our database
    const credential = await useDatabase().sql`...`

    // If the credential is not found, there is no account to log in to
    if (!credential)
      throw createError({ statusCode: 400, message: 'Credential not found' })

    return credential
  },
  async onSuccess(event, { credential, authenticationInfo }) {
    // The credential authentication has been successful
    // We can look it up in our database and get the corresponding user
    const db = useDatabase()
    const user = await db.sql`...`

    // Update the counter in the database (authenticationInfo.newCounter)
    await db.sql`...`

    // Set the user session
    await setUserSession(event, {
      user: {
        id: user.id
      },
      loggedInAt: Date.now(),
    })
  },
})
```

---

TITLE: Implementing WebAuthn Registration Handler
DESCRIPTION: Server-side implementation of WebAuthn registration process using defineWebAuthnRegisterEventHandler. Handles user validation and credential storage.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_15

LANGUAGE: typescript
CODE:

```
// server/api/webauthn/register.post.ts
import { z } from 'zod'
export default defineWebAuthnRegisterEventHandler({
  // optional
  async validateUser(userBody, event) {
    // bonus: check if the user is already authenticated to link a credential to his account
    // We first check if the user is already authenticated by getting the session
    // And verify that the email is the same as the one in session
    const session = await getUserSession(event)
    if (session.user?.email && session.user.email !== userBody.userName) {
      throw createError({ statusCode: 400, message: 'Email not matching curent session' })
    }

    // If he registers a new account with credentials
    return z.object({
      // we want the userName to be a valid email
      userName: z.string().email()
    }).parse(userBody)
  },
  async onSuccess(event, { credential, user }) {
    // The credential creation has been successful
    // We need to create a user if it does not exist
    const db = useDatabase()

    // Get the user from the database
    let dbUser = await db.sql`...`
    if (!dbUser) {
      // Store new user in database & its credentials
      dbUser = await db.sql`...`
    }

    // we now need to store the credential in our database and link it to the user
    await db.sql`...`

    // Set the user session
    await setUserSession(event, {
      user: {
        id: dbUser.id
      },
      loggedInAt: Date.now(),
    })
  },
})
```

---

TITLE: WebAuthn Challenge Implementation
DESCRIPTION: Implementation of WebAuthn challenge storage and retrieval for enhanced security against replay attacks.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_17

LANGUAGE: typescript
CODE:

```
export default defineWebAuthnAuthenticateEventHandler({
  async storeChallenge(event, challenge, attemptId) {
    // Store the challenge in a KV store or DB
    await useStorage().setItem(`attempt:${attemptId}`, challenge)
  },
  async getChallenge(event, attemptId) {
    const challenge = await useStorage().getItem(`attempt:${attemptId}`)

    // Make sure to always remove the attempt because they are single use only!
    await useStorage().removeItem(`attempt:${attemptId}`)

    if (!challenge)
      throw createError({ statusCode: 400, message: 'Challenge expired' })

    return challenge
  },
  async onSuccess(event, { authenticator }) {
    // ...
  },
})
```

---

TITLE: Vue Frontend Implementation for WebAuthn
DESCRIPTION: Client-side Vue implementation for WebAuthn registration and authentication, including form handling and session management.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_18

LANGUAGE: vue
CODE:

```
<script setup lang="ts">
const { register, authenticate } = useWebAuthn({
  registerEndpoint: '/api/webauthn/register', // Default
  authenticateEndpoint: '/api/webauthn/authenticate', // Default
})
const { fetch: fetchUserSession } = useUserSession()

const userName = ref('')
async function signUp() {
  await register({ userName: userName.value })
    .then(fetchUserSession) // refetch the user session
}

async function signIn() {
  await authenticate(userName.value)
    .then(fetchUserSession) // refetch the user session
}
</script>

<template>
  <form @submit.prevent="signUp">
    <input v-model="userName" placeholder="Email or username" />
    <button type="submit">Sign up</button>
  </form>
  <form @submit.prevent="signIn">
    <input v-model="userName" placeholder="Email or username" />
    <button type="submit">Sign in</button>
  </form>
</template>
```

---

TITLE: Creating Database Schema for WebAuthn Authentication
DESCRIPTION: SQL schema for creating users and credentials tables to store WebAuthn authentication data. Includes user information and credential details like public keys, counters, and transport methods.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_14

LANGUAGE: sql
CODE:

```
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS credentials (
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  id TEXT UNIQUE NOT NULL,
  publicKey TEXT NOT NULL,
  counter INTEGER NOT NULL,
  backedUp INTEGER NOT NULL,
  transports TEXT NOT NULL,
  PRIMARY KEY ("userId", "id")
);
```

---

TITLE: Enabling WebAuthn in Nuxt Config
DESCRIPTION: Configuration for enabling WebAuthn (passkey) support in the Nuxt Auth Utils module.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_13

LANGUAGE: typescript
CODE:

```
export default defineNuxtConfig({
  auth: {
    webAuthn: true
  }
})
```

---

TITLE: Installing WebAuthn Dependencies
DESCRIPTION: Command to install the required dependencies for WebAuthn (passkey) support in Nuxt Auth Utils.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_12

LANGUAGE: bash
CODE:

```
npx nypm i @simplewebauthn/server@11 @simplewebauthn/browser@11
```

---

TITLE: Implementing Authenticated WebSocket Handler with Nuxt Auth Utils
DESCRIPTION: This snippet demonstrates how to create a WebSocket handler in Nuxt that uses requireUserSession to authenticate users before upgrading connections. It also sends personalized messages to the authenticated user.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_24

LANGUAGE: ts
CODE:

```
// server/routes/ws.ts
export default defineWebSocketHandler({
  async upgrade(request) {
    // Make sure the user is authenticated before upgrading the WebSocket connection
    await requireUserSession(request)
  },
  async open(peer) {
    const { user } = await requireUserSession(peer)

    peer.send(`Hello, ${user.name}!`)
  },
  message(peer, message) {
    peer.send(`Echo: ${message}`)
  },
})
```

---

TITLE: Using WebSocket Connection in Vue Component
DESCRIPTION: This Vue component demonstrates how to use the useWebSocket composable to connect to a secure WebSocket endpoint. It includes buttons for opening/closing the connection and sending messages, plus displays the connection status and received data.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_25

LANGUAGE: vue
CODE:

```
<script setup>
const { status, data, send, open, close } = useWebSocket('/ws', { immediate: false })

// Only open the websocket after the page is hydrated (client-only)
onMounted(open)
</script>

<template>
  <div>
    <p>Status: {{ status }}</p>
    <p>Data: {{ data }}</p>
    <p>
      <button @click="open">Open</button>
      <button @click="close(1000, 'Closing')">Close</button>
      <button @click="send('hello')">Send hello</button>
    </p>
  </div>
</template>
```

---

TITLE: Enabling WebSocket Support in Nuxt Config
DESCRIPTION: This code enables WebSocket support in a Nuxt application by configuring the Nitro experimental WebSocket feature in the nuxt.config.ts file.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_23

LANGUAGE: ts
CODE:

```
export default defineNuxtConfig({
  nitro: {
    experimental: {
      websocket: true
    }
  }
})
```

---

TITLE: Using AuthState Component with Placeholder Slot in Vue
DESCRIPTION: This snippet shows how to use the AuthState component with a placeholder slot that displays while the user session is being fetched. This is useful for prerendered pages to provide a better user experience during loading states.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_22

LANGUAGE: vue
CODE:

```
<template>
  <header>
    <AuthState>
      <template #default="{ loggedIn, clear }">
        <button v-if="loggedIn" @click="clear">Logout</button>
        <NuxtLink v-else to="/login">Login</NuxtLink>
      </template>
      <template #placeholder>
        <button disabled>Loading...</button>
      </template>
    </AuthState>
  </header>
</template>
```

---

TITLE: Session Extension Plugin Implementation
DESCRIPTION: Nitro plugin implementation for extending user sessions and handling session-related hooks.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_19

LANGUAGE: typescript
CODE:

```
// server/plugins/session.ts
export default defineNitroPlugin(() => {
  // Called when the session is fetched during SSR for the Vue composable (/api/_auth/session)
  // Or when we call useUserSession().fetch()
  sessionHooks.hook('fetch', async (session, event) => {
    // extend User Session by calling your database
    // or
    // throw createError({ ... }) if session is invalid for example
  })

  // Called when we call useUserSession().clear() or clearUserSession(event)
  sessionHooks.hook('clear', async (session, event) => {
    // Log that user logged out
  })
})
```

---

TITLE: Configuring Password Hashing Options
DESCRIPTION: Configuration example for customizing the scrypt options for password hashing in the Nuxt config.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_9

LANGUAGE: typescript
CODE:

```
export default defineNuxtConfig({
  modules: ['nuxt-auth-utils'],
  auth: {
    hash: {
      scrypt: {
        // See https://github.com/adonisjs/hash/blob/94637029cd526783ac0a763ec581306d98db2036/src/types.ts#L144
      }
    }
  }
})
```

---

TITLE: Enabling AT Protocol in Nuxt Config
DESCRIPTION: Configuration for enabling AT Protocol (Bluesky) support in the Nuxt Auth Utils module.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_11

LANGUAGE: typescript
CODE:

```
export default defineNuxtConfig({
  auth: {
    atproto: true
  }
})
```

---

TITLE: Installing AT Protocol Dependencies
DESCRIPTION: Command to install the required dependencies for AT Protocol (Bluesky) authentication support.

SOURCE: https://github.com/atinux/nuxt-auth-utils/blob/main/README.md#2025-04-21_snippet_10

LANGUAGE: bash
CODE:

```
npx nypm i @atproto/oauth-client-node @atproto/api
```
