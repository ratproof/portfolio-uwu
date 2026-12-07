// Your Spotify app credentials, from https://developer.spotify.com/dashboard
// (create an app, then copy its Client ID and Client secret).
//
// This file is only imported by the server-side function in api/spotify.ts, so it is not
// bundled into the website. But this repo is public, so anyone can read these values on GitHub.
// They only give access to Spotify's public catalogue, and you can rotate the secret any time
// in the dashboard. SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET env vars, if set, win over this.
export const spotifyConfig = {
  clientId: "e2e1ee2f0de245549140e7ff8b8818e7",
  clientSecret: "b40961ba7ee2453bba7758514f1c9d2d",
};
