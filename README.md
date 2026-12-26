# Fusion SQL Developer

A free SQL worksheet for **Oracle Fusion Cloud**. It runs inside **Oracle APEX**, looks like the SQL worksheet in Oracle Database Actions, and lets you run read-only `SELECT` queries on your Fusion pod from the browser.

![A query result in the worksheet](docs/images/12-results.jpg)

The screenshots below use made-up demo data. Your own results will show your own Fusion data.

## What you get

- A SQL editor with colors, autocomplete for Fusion table names, and a results grid that stays smooth with thousands of rows.
- Copy cells straight into Excel. Download results as CSV, TSV or JSON.
- Save your queries online under **My scripts** (press Ctrl+S).
- Query history, snippets, and a place to keep more than one Fusion pod.
- Read-only. It can not change anything in Fusion.

## How it works, in one minute

The app lives in your own APEX workspace. When you run a query, the app sends it to Fusion's BI Publisher, BI Publisher runs it, and the rows come back to your screen. The first time you connect, the app puts two small helper files into a folder called `FusionSQL` in your BI Publisher "My Folders". You do not need to build anything by hand.

## Before you start

You need three things:

1. **A web browser.** Chrome, Edge or Firefox all work.
2. **A Fusion Cloud login.** The user needs the BI Publisher roles that let it create reports. Usually that means **BI Author** (or an admin who has it). If you are not sure, see [Troubleshooting](#troubleshooting).
3. **An APEX workspace.** If you do not have one, step 1 shows you how to get a free one. It takes a few minutes.

You do not need to install anything on your computer.

## Step 1. Get a free APEX workspace

Skip this step if you already have an APEX workspace.

1. Open <https://oracleapex.com/ords/_/landing>.

   ![Oracle APEX landing page](docs/images/01-landing.jpg)

2. Choose **Oracle APEX** and go to the sign-in page. Under the sign-in box, click **Request a Workspace**.

   ![The APEX sign-in page](docs/images/02-signin.jpg)

3. Fill in the form and submit it. Oracle emails you a link when the workspace is ready. Follow the link, set a password, and sign in.

   ![The request form](docs/images/03-request-workspace.jpg)

You will use three things when you sign in: the **workspace name**, your **email**, and your **password**.

## Step 2. Download this project

1. Click the green **Code** button at the top of this page, then **Download ZIP**.
2. Unzip it. You only need two files from the `install` folder:
   - `1-database.sql`
   - `2-app.sql`

## Step 3. Create the database objects

This creates the tables the app needs.

1. Sign in to APEX and open **SQL Workshop**, then **SQL Scripts**.

   ![SQL Workshop](docs/images/04-sql-workshop.png)

2. Click **Upload**, choose `1-database.sql`, and click **Upload**.

   ![Upload dialog](docs/images/05-upload-dialog.png)

3. In the list, click the **Run** icon next to your script. On the next page click **Run** again.

   ![Run confirmation](docs/images/06-run-script.png)

4. You should see **4 statements processed, 4 successful, 0 with errors**.

   ![Script results](docs/images/07-script-results.png)

   If you see errors, jump to [Troubleshooting](#troubleshooting).

It is safe to run this script again later. It will not delete your data.

## Step 4. Import the app

1. Go to **App Builder**, then click **Import**.
2. Click the box and choose the file `2-app.sql`. Leave the file type as **Application, Page or Component Export**. Click **Next**.

   ![Choosing the file](docs/images/08a-import-file.png)

3. The next page shows details about the app. The defaults are right: your schema is already picked, **Build Status** is **Run and Build Application**, and **Auto Assign New Application ID** is ticked. Click **Import Application**.

   ![Import options](docs/images/08b-import-options.png)

4. After a few seconds you see **Application Imported**. Click **Run Application**.

   ![Application imported](docs/images/08c-import-done.png)

5. Sign in with the same APEX email and password you use for the workspace.

## Step 5. Add your Fusion pod

1. In the app, click the connection name at the top (it says **No connection**), then **Add connection**.
2. Fill in the form:

   | Box | What to type |
   |---|---|
   | Connection name | Any name you like, for example `My Fusion pod` |
   | Fusion pod URL | The start of your Fusion address, for example `https://abcd.fa.us2.oraclecloud.com`. No slash at the end. |
   | Authentication method | Local (or SSO, see [Company single sign-on](#company-single-sign-on-sso)) |
   | Fusion username | The username you use to sign in to Fusion |
   | Password | Your Fusion password |

   ![The connection form](docs/images/10-connection.jpg)

3. Click **Check connection**. It checks your login, puts two small helper files into `My Folders/FusionSQL` in BI Publisher if they are not there yet (about 10 seconds), and runs a tiny test query. You want to see a green tick and **Setup is good**.

   ![A good test](docs/images/11-connection-test.jpg)

4. Click **Create Connection**.

Your Fusion password is stored encrypted in your own workspace. Read [docs/SECURITY.md](docs/SECURITY.md) to see what that does and does not protect against.

## Step 6. Run your first query

Type this in the editor and press **Ctrl+Enter**:

```sql
select count(*) from ap_invoices_all
```

You should see a number come back in a second or two. The grid below the editor shows the rows. Try these next:

- Type a table name in the search box at the top and press Enter to find Fusion tables.
- Click a cell, hold Shift and click another to select a block, then press Ctrl+C and paste into Excel.
- Press Ctrl+S to save the query under **My scripts**.

That is it. You are set up.

## Everyday tips

- **Rows box.** It sets how many rows to fetch each time (default 100). Click **Fetch next** to get more.
- **Where is my work saved?** Your scripts, history, snippets and connections are saved in your own APEX workspace database. A draft of the open tab is also kept in your browser.
- **Several pods.** Click the connection name and choose **Add connection**.
- **Session setup (optional).** Under **Advanced** on a connection you can add a few lines that run before every query, for example to pick a business unit with `MO_GLOBAL`. Only `MO_GLOBAL` and `FND_GLOBAL` calls are allowed. After you change it, click **Check connection** again.
- **Custom folder (optional).** Under **Advanced** you can use a shared folder such as `/Custom/FusionSQL` instead of your own My Folders.

## Troubleshooting

**"The helper is not installed on this pod yet, or it needs an update."**
Open the connection and click **Check connection**. It installs the helper.

**Check connection says the helper install failed, or access is denied.**
Your Fusion user probably lacks BI Publisher rights. Ask your Fusion admin to give you the **BI Author** role (or `BIAuthor`). Then try again.

**"Invalid username or password" but you can sign in to Fusion in the browser.**
Check there is no space at the start or end of the username. Make sure the pod URL is only the start of the address, with no path. If your company forces single sign-on only, ask your admin for a normal Fusion user that can sign in with a password.

**Explain Plan does not exist.**
BI Publisher runs queries as a database user that cannot read the performance views, so plans are not possible. This is a Fusion limit, not a bug.

**INSERT, UPDATE, DELETE or DDL are refused.**
On purpose. The tool is read-only.

**Script 1 shows errors in APEX.**
Open the **Results** page, choose **Detail**, and read the error. The most common cause is a workspace that does not allow `UTL_COMPRESS`. Free APEX workspaces allow it. If yours does not, ask your APEX admin.

**The import asks for a parsing schema and the list is empty.**
Your workspace has no schema assigned. Ask your APEX admin to assign one.

## Company single sign-on (SSO)

If your company signs you in to Fusion with single sign-on, MFA or a company login page, you may not have a Fusion password to type in. Choose **SSO** as the authentication method. It needs no help from your Fusion admin.

![The SSO connection form](docs/images/13-sso-dialog.jpg)

**The first time (once per connection):**

1. Click the connection name, then **Add connection**. Under **Authentication method** choose **SSO**, fill in the name and pod URL, and click **Create Connection**.
2. Click **Check connection**. A sign-in window opens. Sign in the way you normally do.
3. On the pod page, click the **Fusion token** bookmark once. To make it, drag the **Fusion token** button from the connection form (under **First sign-in**) to your bookmarks bar. If you added the optional [Chrome and Edge helper](extension/README.md), you can skip the bookmark. You can also paste the code the bookmark copies into the box in the form.
4. The app signs in, adds a few small files to your BI Publisher My Folders (a sign-in page is one of them), and checks the connection.

**After that, signing in is automatic.** About every four hours on the pod we tested (your pod decides), the token runs out. The app then opens a sign-in window by itself. If your single sign-on session is still alive, the window closes within a second. If not, you sign in there. Then the query you were running runs again. The status dot next to the connection is orange while you are signed out.

**How the automatic part works.** The sign-in page is a tiny BI Publisher report in your own folder. Its page runs a small script on your pod's own address. The script reads a short-lived token and hands it to the app window that opened it. The address of the app is written into the page, so a token can only be handed to that app.

**How it works, in plain words.** The helper (or the bookmark) runs on your own, already signed-in Fusion page. It asks the pod for a short-lived sign-in token, the same way Fusion's own pages do, and passes it to this app. The app stores the token encrypted and uses it to talk to BI Publisher. Your password and your company login details are never seen by this app.

**This is a beta feature.** It has not been tested on a real SSO pod yet. Things that may differ on your pod:

- BI Publisher has to accept this token. If you see "unauthorized", ask your Fusion admin whether BI Publisher accepts bearer tokens on its SOAP service.
- The optional helper only works on pods under `oraclecloud.com`. For a company web address, use the bookmark for the first sign-in.
- The token lasts as long as your pod decides.

If you would rather have your Fusion admin register an app once, there is also **OAuth**. See [docs/OAUTH-ADMIN-REQUEST.md](docs/OAUTH-ADMIN-REQUEST.md) for what to ask, and run `install/optional-oauth.sql` the same way as step 3. This route is untested too.

## Try it without Fusion

Open `preview/index.html` in a browser. It is a demo with fake data, handy for a first look. It does not talk to any server.

## Files in this project

| Path | What it is |
|---|---|
| `install/1-database.sql` | Creates the tables and the PL/SQL package |
| `install/2-app.sql` | The APEX app to import |
| `install/optional-oauth.sql` | Optional, for the OAuth experiment |
| `static/` | The app's JavaScript, CSS and the Fusion table list (already inside `2-app.sql`) |
| `scripts/build-table-index.py` | Rebuilds the table list in `static/fusion-tables.json` |
| `extension/` | The sign-in helper for Chrome and Edge (only needed for SSO) |
| `docs/` | Security notes and the OAuth admin request |

## Security in short

- Queries run as the pod's BI Publisher database user, not as you. Share the tool only with people who are already allowed that kind of access.
- The tool only accepts `SELECT` and `WITH` statements.
- Each person only sees their own connections, scripts and history.

The full list is in [docs/SECURITY.md](docs/SECURITY.md). To report a security problem, use GitHub Security Advisories on this repository.

## License

MIT. See [LICENSE](LICENSE). This project is not made by or endorsed by Oracle. Oracle, Fusion and APEX are trademarks of Oracle.
