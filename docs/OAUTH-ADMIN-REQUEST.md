# Request for your Fusion administrator: "Sign in with Fusion" (OAuth)

Copy the text below into an email or ticket. Fill in the two values marked with `< >`.
The tool signs in as each person. That sign-in is used to reach BI Publisher and to write temporary objects into that person's own My Folders, so each person needs the BI Publisher access they would need to create a report there.
For your security review: like any ad-hoc SQL tool that works through BI Publisher, the SQL itself runs as the data source's database user (for example `FUSION_RUNTIME`). Fusion's per-user data security does not apply to what a query can read. Please decide who may use the tool with that in mind.

---

**Subject:** Please register an OAuth application so a read-only SQL worksheet tool can sign in with our Fusion accounts

Hello,

I use a small open-source worksheet tool (Fusion SQL Developer for Oracle APEX, https://github.com/pvsairam/OFSD) to run read-only SELECT queries on our Fusion pod through BI Publisher. It currently needs a Fusion username and password typed into it. I would like it to use "Sign in with Fusion" instead, so nobody types a password into the tool. For that I need the following two things.

**1. Register one confidential application in our identity domain**

In the OCI console: Identity and Security, Domains, (our domain), Integrated applications, Add application, **Confidential application**.

| Setting | Value |
|---|---|
| Name | Fusion SQL Developer |
| Client configuration | **Configure this application as a client now** |
| Allowed grant types | **Authorization code** and **Refresh token** |
| Redirect URL | `<the Redirect URI shown in the tool's Connection window>` |
| Token issuance policy / Resources | Add our **Fusion Applications** resource, so the token is valid for Fusion |
| Application state | Activate |

Please send me back:
- the **Client ID** and **Client secret**,
- the **identity domain URL**, for example `https://idcs-xxxxxxxx.identity.oraclecloud.com`,
- the exact **scope** text for Fusion. It usually looks like `urn:opc:resource:fa:instanceid=<instance id>urn:opc:resource:consumer::all`. I add `offline_access` so the tool can renew the sign-in without asking again.

**2. Turn on one BI Publisher setting**

In BI Publisher: Administration, Runtime Configuration, Properties, **All Outputs**, set **Enable OAuth for SOAP Webservices** to on, and save.

Without this, BI Publisher rejects OAuth tokens on its SOAP service.

**What the tool does with this**
- It only runs SELECT statements. It cannot change data.
- It works through BI Publisher, so a query runs as the data source's database user (for example `FUSION_RUNTIME`), as with any ad-hoc SQL tool on BI Publisher. Fusion's per-user data security does not apply to what a query can read, so I will only share the tool with people who are already allowed that kind of access.
- It creates a short-lived temporary folder in the signed-in user's own BI Publisher My Folders for each query and deletes it afterwards.
- It stores the access and refresh tokens encrypted in the user's own APEX workspace.

Thank you.

---

## Notes for you (not for the admin)

- The Redirect URI is shown in the app in the **Add connection** window, with the connection type set to OAuth. It ends in `/sf/oauth/callback`. The admin must enter it exactly, with no extra slash.
- If your admin cannot register an application, the username and password connection still works with a Fusion-side user .
- If tokens are still rejected after both steps, tell us the exact message from **Test**. Some pods route this through a different service and we can adapt.
