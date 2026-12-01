// Shared config for the catchupcolumn.com static pages.
// Fill the store URLs in when the listings go live — an empty string hides the
// corresponding button, and a page shows its "coming soon" line when every one
// is empty.
window.CUC = {
  appScheme: 'catchupcolumn',
  appStoreUrl: '',
  playStoreUrl: '',
  // A TestFlight public link (https://testflight.apple.com/join/…), so the
  // join page can get the test Groups into the app before the store listing
  // exists (LOOP_SPEC §1). Clear it once appStoreUrl is set.
  testFlightUrl: '',
  // The join page (/join/{code}) reads the invitation with the anon-callable
  // get_invite_preview RPC. Both values are public by design: the same URL and
  // anon key are inlined into every copy of the app. The anon key can only do
  // what RLS and the RPC grants allow an unsigned caller to do.
  supabaseUrl: 'https://wvaxfyhihcfilewygtzp.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2YXhmeWhpaGNmaWxld3lndHpwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU2OTY1NzMsImV4cCI6MjA5MTI3MjU3M30.EdUwL-LinudJdzNwe0ztAzx2J4wp20bvVaTXgAAOKWA',
};
