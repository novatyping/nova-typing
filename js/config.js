/* Nova Typing — site configuration.
   Connected to the live Supabase project "Nova Typing" (Mumbai region).
   The anon key below is the public client key; website mein rakhna safe hai
   because Row Level Security protects the database.
   Service-role key kabhi yahan mat daalein. */
window.NOVA_CONFIG = {
  siteName: 'Nova Typing',
  version: '1.8.16',
  ownerEmail: 'dawershah229@gmail.com', // sirf ye account Notice Board + Social Links control karega (Profile se)
  developer: 'MrHCM (DAWAR MASOOD)',
  siteUrl: 'https://nova-typing.vercel.app', // live website URL (PDF footer link bhi yahi se aata hai); apna domain lagne par yahan badlein
  youtube: 'https://youtube.com/@upcominghcm', // default; owner Profile > Social Links se badal sakta hai (Supabase site_settings)
  telegram: 'https://t.me/novatypingtelegramchannel',
  whatsapp: '', // default: Coming soon — owner Profile > Social Links se number/link set karega
  testAudio: 'audio/test-audio.mp3', // owner ki bheji hui 10-minute typing sound (exact file, 64kbps compressed)
  supabaseUrl: 'https://xhwotcwhfmyyzhksljzi.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhod290Y3doZm15eXpoa3NsanppIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg2MTA0NzYsImV4cCI6MjExNDE4NjQ3Nn0.ZLKLNMtxmZILQArghdmsQDrTGPbkcIJb28u7lMoDJn8', // legacy anon public key
};
