# Sign-in helper for Chrome and Edge

A tiny browser extension that lets Fusion SQL Developer sign in to your Fusion pod after you log in with company single sign-on (SSO). You add it once. After that, signing in is one click.

You only need this if you use **SSO** as the authentication method. If you sign in with a Fusion username and password, skip this page.

## Add it (about one minute)

You need the project folder on your computer (the one you downloaded from GitHub). The extension lives in its `extension` folder.

**Chrome**

1. Open a new tab and go to `chrome://extensions`.
2. Turn on **Developer mode** (switch in the top right corner).
3. Click **Load unpacked**.
4. Pick the `extension` folder from the project and click **Select Folder**.

**Edge**

1. Open a new tab and go to `edge://extensions`.
2. Turn on **Developer mode** (switch in the lower left corner).
3. Click **Load unpacked**.
4. Pick the `extension` folder from the project.

You should now see **Fusion SQL Developer sign-in helper** in the list. Do not delete or move the `extension` folder afterwards. The browser reads it from there.

## How you use it

1. In Fusion SQL Developer, create a connection and choose **SSO**.
2. Click **Check connection**.
3. A sign-in window opens with your pod's own sign-in page. Sign in the way you normally do, with a username and password, or SSO and MFA.
4. The helper notices you are signed in, asks the pod for a short-lived token, and sends you back to the app. The window closes and your connection is ready.

The first time, a small box appears on the pod page asking you to allow the app. Choose **Always allow this app** if you trust it. After that it is automatic. When the token runs out (about four hours on the pod we tested, your pod decides), the app opens the sign-in window again. If your single sign-on session is still alive, it finishes without asking you for anything, and your query runs again by itself.

## What it can and cannot do

- It only works on pages under `oraclecloud.com`, which is where Fusion pods live. If your pod has a company web address instead, use the bookmark method that is described in the app (under **No helper?**).
- It does nothing on a pod page unless the app opened that window for a sign-in.
- It never sees your password. It only sees the pod's own answer to the token request.
- It sends the token to the app address you allowed, and nowhere else.
- The first time for each app address it asks you to allow it. This stops a stranger's web link from collecting a token for your pod.

## Remove it

Go back to `chrome://extensions` (or `edge://extensions`) and click **Remove** on the helper. To forget the apps you allowed, remove and add it again.

## If something does not work

- The sign-in window stays open after you sign in and nothing happens: the helper is probably not added, or the pod is not under `oraclecloud.com`. Check the list on the extensions page, or use the bookmark method.
- The small box does not appear: reload the pod tab once. Then click **Check connection** again.
- Your pod says it is not allowed: your Fusion admin may block bearer tokens on BI Publisher. See the troubleshooting part of the main README.
