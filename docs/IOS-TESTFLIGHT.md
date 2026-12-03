# DeskPanel on an iPhone with TestFlight

TestFlight is Apple's own channel for testing an app. DeskPanel installs on your iPhone over the air: **no cable, no third-party tool,
nothing to renew every 7 days** (a build lasts 90 days), and it works from a Windows PC as well as a Mac, because GitHub builds the app
on a Mac for you.

It needs a paid **Apple Developer Program** membership (about $99 a year). Do the setup once:

1. **Join the program**: <https://developer.apple.com/programs/> (an individual account is enough). Note your **Team ID**
   (developer.apple.com › Account › Membership details, 10 characters).
2. **Create the app record**: <https://appstoreconnect.apple.com> › Apps › **+** › New App. Platform iOS, any name that is not taken
   (for example "DeskPanel Panel"), language, **bundle ID `dev.yso.deskpanel.ios`** (register it under Certificates, Identifiers &
   Profiles › Identifiers if it is not in the list), any SKU.
3. **Create an API key**: App Store Connect › Users and Access › Integrations › **App Store Connect API** › Team Keys › **+**, access
   **App Manager**. Note the **Key ID** and the **Issuer ID** on that page and download the `AuthKey_XXXXXXXX.p8` file (Apple lets you
   download it only once).
4. **Add four secrets** to the GitHub repository (Settings › Secrets and variables › Actions):
   | Secret | Value |
   |---|---|
   | `APPLE_TEAM_ID` | the Team ID from step 1 |
   | `ASC_KEY_ID` | the Key ID |
   | `ASC_ISSUER_ID` | the Issuer ID |
   | `ASC_KEY_P8_BASE64` | the key file, base64-encoded: `base64 -i AuthKey_XXXXXXXX.p8` (Mac), `certutil -encode` or `[Convert]::ToBase64String([IO.File]::ReadAllBytes('AuthKey_XXXXXXXX.p8'))` (Windows PowerShell) |
5. **Run it**: GitHub › Actions › **testflight** › Run workflow. It builds, signs with Apple's automatic signing and uploads (10 to 20
   minutes). Apple then processes the build for a few more minutes.
6. **Add yourself as a tester**: App Store Connect › your app › TestFlight › **Internal Testing** › **+** › add your own Apple ID
   (internal testers need no Apple review).
7. **On the iPhone**: install **TestFlight** from the App Store, open the invite you got by email (or in the TestFlight app), and tap
   **Install**. Updates arrive the same way: run the workflow again and TestFlight offers the new build.

Every run uploads a build with a higher build number (the run number), so you can run it as often as you like.
