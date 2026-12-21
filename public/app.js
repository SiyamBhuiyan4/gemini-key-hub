'use strict';
const $=s=>document.querySelector(s);
const TX={
tag:['আপনার Gemini key, এক জায়গায়','All your Gemini keys in one place'],
signin:['সাইন ইন','Sign in'],user:['ইউজারনেম','Username'],pass:['পাসওয়ার্ড','Password'],logout:['বের হন','Sign out'],noacc:['অ্যাকাউন্ট নেই? অ্যাডমিনের কাছ থেকে নিন।','No account? Ask the admin for one.'],
live:['চলছে','Live'],down:['সার্ভারে যোগাযোগ হচ্ছে না','Cannot reach the server'],
t_over:['সারসংক্ষেপ','Overview'],t_keys:['Keys','Keys'],t_users:['ইউজার','Users'],t_chat:['চ্যাট','Chat'],t_connect:['কানেক্ট','Connect'],t_models:['Models','Models'],t_log:['কার্যকলাপ','Activity'],t_give:['আমার key','My keys'],t_wallet:['ওয়ালেট','Wallet'],
s_ready:['এখন ready','Ready now'],s_use:['ব্যবহারে আছে','In use'],s_keys:['মোট key','Total keys'],s_users:['ইউজার','Users'],s_req:['আজ মোট request','Requests today'],
grid:['কোন key কোন model-এ এখন চলবে','Which key works for which model right now'],check:['সব key যাচাই করুন','Check all keys'],checking:['যাচাই চলছে','Checking'],
checkhelp:['প্রতিটি key+model-এ ছোট একটা request যায়। ব্যবহারে থাকা key বাদ যায়।','Sends one tiny request per key and model. Keys in use are skipped.'],
nextup:['পরের key','Next up'],ready:['Ready','Ready'],next:['পরের','next'],inuse:['ব্যবহারে','In use'],usedup:['শেষ','Used up'],rejected:['key বাতিল','Key rejected'],off:['বন্ধ','Off'],unavail:['model নেই','Unavailable'],
back:['আবার চলবে','back in'],expires:['ছাড়বে','frees in'],
lg_ready:['এখনই ব্যবহার করা যাবে','can be used now'],lg_use:['কেউ ব্যবহার করছে','someone is using it'],lg_wait:['limit শেষ — reset-এর অপেক্ষায়','limit reached, waiting for reset'],
av_h:['এখন কোন model চলছে','Models available to you now'],av_ok:['চলছে','available'],av_no:['এখন নেই','not now'],av_back:['আবার','back at'],
e_title:['এখনো কোনো key নেই','No keys yet'],e_text:['প্রথম key যোগ করলেই ব্যবহার শুরু হবে।','Add the first key to get started.'],
add:['key যোগ করুন','Add key'],keys_h:['Gmail ও Key','Gmail accounts & keys'],keys_help:['প্রতিটি key আলাদা Google project-এর হতে হবে (এক Gmail-এ একাধিক project চলবে)। একই project-এর দুইটা key hub নিজেই আটকায়। আসল key কখনো দেখানো হয় না।','Every key must come from its own Google project (one Gmail may have several). The hub refuses two keys from one project. Real keys are never shown.'],
edit:['এডিট','Edit'],rekey:['key বদলান','Replace key'],turnoff:['বন্ধ করুন','Turn off'],turnon:['চালু করুন','Turn on'],del:['মুছুন','Delete'],owner:['দিয়েছেন','from'],shared:['সবার জন্য','shared'],private:['শুধু নিজের','private'],
m_add:['নতুন key যোগ করুন','Add a Gemini key'],m_gmail:['Gmail (ঐচ্ছিক)','Gmail (optional)'],m_gmail_h:['শুধু মনে রাখার জন্য — কোন account-এর key','Just a note for you — which account the key belongs to'],m_label:['নাম (ঐচ্ছিক)','Name (optional)'],
m_key:['Gemini API key','Gemini API key'],m_key_h:['aistudio.google.com/apikey থেকে নিন — প্রতিটি key-র জন্য আলাদা Google project লাগবে।','Get it at aistudio.google.com/apikey — use a separate Google project for every key.'],
m_share:['অন্যরাও এই key ব্যবহার করতে পারবে (pool-এ শেয়ার)','Let others use this key too (share with the pool)'],m_share_h:['না দিলে key-টা শুধু আপনার — আর আপনার নিজের key-তে কোনো দৈনিক limit নেই।','If unticked the key is yours alone — and your own keys have no daily limit.'],
show:['দেখান','Show'],hide:['লুকান','Hide'],cancel:['বাতিল','Cancel'],save:['সেভ','Save'],verify:['যাচাই করে যোগ করুন','Verify & add'],verifying:['Google-এ যাচাই হচ্ছে…','Checking with Google…'],
added:['key যোগ হয়েছে','Key added'],saved:['সেভ হয়েছে','Saved'],deleted:['মুছে ফেলা হয়েছে','Deleted'],
m_edit:['Gmail ও নাম বদলান','Edit Gmail and name'],m_rekey:['নতুন key বসান','Replace the key'],m_del:['মুছে ফেলবেন?','Delete this?'],m_del_t:['এটা চিরতরে মুছে যাবে।','This will be removed for good.'],
u_h:['ইউজার','Users'],u_add:['নতুন ইউজার','New user'],u_name:['ইউজারনেম','Username'],u_pw:['পাসওয়ার্ড (কমপক্ষে ১০)','Password (min 10)'],u_lim:['দিনে কয়টা pool request','Pool requests per day'],
u_help:['শুধু আপনি ইউজার বানাতে পারেন — সাইন-আপ নেই। পাসওয়ার্ড hash করে রাখা হয়।','Only you can create users — there is no sign-up. Passwords are stored hashed.'],
d_over:['এক নজরে সব key, কে ব্যবহার করছে, আর কোনটা কখন ফিরবে','Every key at a glance — who is using what, and when used-up keys come back'],
d_keys:['Gmail account আর তাদের Gemini key — আসল key কখনো দেখানো হয় না','Gmail accounts and their Gemini keys — real keys are never shown'],
d_users:['কে কত ব্যবহার করছে, limit, আর account','Who uses how much, their limits and accounts'],
d_chat:['ব্রাউজার থেকেই hub ব্যবহার করে কথা বলুন','Talk to Gemini through the hub, right in the browser'],
d_connect:['আপনার বট, স্ক্রিপ্ট বা AI এজেন্টকে hub-এ যুক্ত করুন','Connect your bots, scripts and AI agents to the hub'],
d_models:['কোন model ব্যবহার হবে আর তাদের limit','Which models are offered, and their limits'],
d_reqlog:['প্রতিটি request — কে, কোন model, কোন key, ফলাফল','Every request — who, which model, which key, and the result'],
d_log:['key যোগ, limit শেষ, ইউজার তৈরি — গুরুত্বপূর্ণ ঘটনা','Keys added, limits reached, users created — the important events'],
d_wallet:['আজ কত ব্যবহার করলেন আর কত বাকি','How much you used today and what is left'],
d_give:['নিজের Gemini key দিন — আগে আপনার কাজেই লাগবে, limit ছাড়া','Add your own Gemini keys — used for you first, without a limit'],
sec1:['এনক্রিপ্টেড key','Encrypted keys'],sec2:['Hash করা পাসওয়ার্ড','Hashed passwords'],sec3:['সাইন-আপ নেই','Invite only'],
u_today:['আজ','today'],u_left:['বাকি','left'],u_lim:['limit','limit'],u_limunk:['limit অজানা','limit unknown'],u_perday:['/দিন','/day'],u_reset:['গণনা আবার ০ হবে','Counts reset at'],
grid_help:['প্রতিটি ঘরে: আজ কয়টা request হলো / Google-এর দিনের limit, আর কত % বাকি। % শুধু hub-এর নিজের গণনা — একই project-এর key অন্য কোথাও ব্যবহার হলে আসল বাকি কম হবে। Limit না জানলে hub প্রথম 429 থেকে নিজেই শিখে নেয় (Models-এ নিজেও বসাতে পারেন)।','Each cell: requests today / Google\'s daily limit, and the % left. The % is the hub\'s own count — if the same project is used elsewhere, the real remainder is lower. If the limit is unknown the hub learns it from Google\'s first 429 (you can also set it in Models).'],
ks_h:['কোন key এখন চলবে','Which key works right now'],ms_h:['Model অনুযায়ী আজকের অবস্থা','Today by model'],ms_ready:['key ready','keys ready'],ms_left:['আজ বাকি','left today'],ms_used:['আজ ব্যবহার','used today'],
ms_back:['পরের key ফিরবে','next key back in'],ms_none:['সব key এখন চলছে','every key works now'],ms_unk:['limit অজানা','limit unknown'],
g_show:['সব key × model বিস্তারিত দেখাও','Show every key × model'],g_hide:['বিস্তারিত লুকাও','Hide details'],ks_sum:['টা key ঠিক আছে','keys fine'],ks_issue:['টায় কিছু model শেষ','partly used up'],ks_down:['টা এখন চলবে না','not usable now'],
kq_ph:['খুঁজুন: নাম, Gmail বা key-এর শেষ ৪ অক্ষর','Search: name, Gmail or last 4 of key'],kq_none:['কিছু পাওয়া যায়নি','Nothing found'],uu_help:['প্রতিটি ইউজার নিজের username আর password দিয়ে ঢোকে, সাইন-আপ নেই। "আজ pool" = আজ hub-এর key থেকে কয়টা request, পাশে তার দিনের limit।','Each user signs in with their own username and password; there is no sign-up. "Today pool" = requests from the hub\'s keys today, next to their daily limit.'],ks_ok:['চলবে','Works'],ks_part:['কিছু model চলবে','Partly'],ks_no:['এখন চলবে না','Not now'],ks_works:['চলছে','works'],
ks_out:['শেষ','used up'],ks_back:['ফিরবে','back in'],ks_all:['সব model চলছে','all models work'],ks_help:['সবুজ = এই model-এ এখনই ব্যবহার করা যাবে। লাল = আজকের limit শেষ, পাশে কখন আবার চলবে।','Green = usable now. Red = today\'s limit used up, with when it comes back.'],
cn_tools:['AI app-এ বসান','Use in AI apps'],
t_logs:['লগ','Logs'],lg_h:['সাম্প্রতিক request','Recent requests'],lg_err:['শুধু error','Errors only'],lg_all:['সব','All'],lg_none:['এখনো কোনো request নেই','No requests yet'],
bulk:['একসাথে অনেক key','Add many keys'],bulk_h:['প্রতি লাইনে একটা key। চাইলে সাথে Gmail আর একটা নাম (মাঝে স্পেস)।','One key per line. Optionally a Gmail and a name on the same line (space between).'],bulk_go:['যোগ করুন','Add all'],bulk_done:['শেষ','Done'],
disc:['Google থেকে model আনুন','Fetch models from Google'],disc_h:['আপনার একটা key দিয়ে Google-এর model তালিকা আনা হয়েছে। যেগুলো চান টিক দিন।','Fetched from Google with one of your keys. Tick the ones you want.'],disc_add:['যোগ করুন','Add selected'],md_embed:['Embedding','Embedding'],
u_rpm:['প্রতি মিনিটে সর্বোচ্চ (০ = সীমা নেই)','Max per minute (0 = no limit)'],csv:['CSV ডাউনলোড','Download CSV'],u_pool:['আজ pool','Pool today'],u_own:['আজ নিজের key','Own keys today'],u_tok:['আজ token','Tokens today'],u_treq:['মোট request','Total req'],u_ttok:['মোট token','Total tokens'],u_keys:['কয়টা key ছুঁয়েছে','Keys used'],u_given:['key দিয়েছে','Keys given'],u_last:['শেষ ব্যবহার','Last used'],
u_detail:['বিস্তারিত','Details'],u_limit:['limit','Limit'],u_pwreset:['নতুন পাসওয়ার্ড','New password'],u_bykey:['কোন key কতবার','Per key'],u_bymodel:['কোন model কতবার','Per model'],u_byday:['গত ১৪ দিন','Last 14 days'],requests:['request','requests'],tokens:['token','tokens'],
tk_h:['আপনার API key','Your API keys'],tk_help:['এই key দিয়ে আপনার বট, স্ক্রিপ্ট বা AI এজেন্ট hub ব্যবহার করবে। আসল Gemini key কখনো দেখা যায় না।','Your bots, scripts and AI agents use these to reach the hub. They never see a real Gemini key.'],
tk_add:['নতুন API key','New API key'],tk_rules:['সুরক্ষা নিয়ম','Safety rules'],tk_rules_h:['এই key-এর সুরক্ষা নিয়ম (খালি বা 0 = কোনো নিয়ম নেই)','Safety rules for this key (empty or 0 = no rule)'],
tk_dl:['দিনে সর্বোচ্চ request','Max requests per day'],tk_rpm:['মিনিটে সর্বোচ্চ request','Max requests per minute'],tk_kinds:['কী কাজে চলবে','What it may be used for'],
tk_k_text:['লেখা (chat)','Text (chat)'],tk_k_tts:['ভয়েস','Voice'],tk_k_embed:['Embedding','Embedding'],tk_mo:['এক উত্তরে সর্বোচ্চ token','Max tokens per answer'],
tk_exp:['কত দিন পর নিজে বন্ধ হবে','Expires after (days)'],tk_ips:['শুধু এই IP থেকে চলবে (কমা দিয়ে)','Only from these IPs (comma separated)'],
tk_guard:['দিনে এর বেশি আলাদা IP থেকে চললে নিজে বন্ধ হবে','Pause itself if used from more than this many IPs a day'],
tk_preset:['ওয়েবসাইট চ্যাটবটের জন্য নিরাপদ মান বসাও','Fill safe values for a website chatbot'],
tk_pause:['থামাও','Pause'],tk_resume:['চালু করো','Resume'],tk_rotate:['নতুন secret','New secret'],
tk_rotate_t:['এই key-এর জন্য নতুন secret বানানো হবে। পুরনোটা সাথে সাথে বন্ধ হবে — যেখানে পুরনোটা বসানো আছে সেখানে নতুনটা বসাতে হবে। নিয়ম আর হিসাব একই থাকবে।','A new secret is made for this key. The old one stops at once — replace it wherever it is used. Rules and history stay.'],
tk_until:['মেয়াদ','expires'],tk_paused:['থামানো','Paused'],tk_expired:['মেয়াদ শেষ','Expired'],tk_today:['আজ','today'],tk_ipsn:['IP','IPs'],tk_noip_hint:['Vercel/Netlify-এর মতো জায়গায় IP বদলায় — সেখানে IP lock না দিয়ে নিচের "নিজে বন্ধ হবে" নিয়ম দাও।','On Vercel/Netlify the IP changes — use the auto-pause rule below instead of an IP lock.'],tk_name:['নাম (কোন বট/স্ক্রিপ্ট)','Name (which bot/script)'],tk_none:['এখনো কোনো API key নেই','No API keys yet'],tk_create:['তৈরি করুন','Create'],
tk_done:['API key তৈরি হয়েছে','API key created'],tk_warn:['এই key এখনই কপি করুন — আর দেখানো হবে না।','Copy this key now — it will not be shown again.'],copy:['কপি','Copy'],copied:['কপি হয়েছে','Copied'],tk_seen:['শেষ ব্যবহার','Last used'],never:['কখনো না','never'],
cn_h:['এজেন্ট/স্ক্রিপ্ট কানেক্ট করুন','Connect an agent or script'],cn_help:['আপনার টুল যে ধরনের API বোঝে সেটা বেছে নিন। YOUR_HUB_KEY-এর জায়গায় উপরের API key বসান।','Pick the style your tool understands. Put your API key in place of YOUR_HUB_KEY.'],
cn_agent:['AI এজেন্টকে বলুন','Tell an AI agent'],
md_h:['Models ও limit','Models & limits'],md_help:['rpd = প্রতি key-তে দিনে কয়টা request। দিলে hub limit শেষ হওয়ার আগেই key বদলায়। ০ = অজানা, Google 429 দিলে শিখবে।','rpd = requests per key per day. If set, the hub switches keys before Google refuses. 0 = unknown; it learns from 429.'],
md_add:['Model যোগ করুন','Add model'],md_name:['Model-এর নাম','Model name'],md_kind:['ধরন','Type'],md_text:['লেখা (text)','Text'],md_tts:['ভয়েস (tts)','Voice (tts)'],md_on:['চালু','Enabled'],unknown:['অজানা','unknown'],
log_h:['সাম্প্রতিক ঘটনা','Recent activity'],log_none:['এখনো কিছু ঘটেনি','Nothing yet'],ago:['আগে','ago'],
g_h:['আমার দেওয়া Gemini key','Gemini keys I contributed'],g_help:['নিজের key দিলে সেটা আগে আপনার কাজেই লাগবে, আর তাতে কোনো দৈনিক limit নেই। চাইলে অন্যদের সাথেও শেয়ার করতে পারেন।','Keys you add are used for you first, with no daily limit. You can also share them with everyone.'],g_none:['আপনি এখনো কোনো key দেননি','You have not added a key yet'],
share_on:['শেয়ার করুন','Share'],share_off:['শুধু নিজের রাখুন','Keep private'],
w_left:['আজ pool থেকে বাকি','Pool requests left today'],w_of:['এর মধ্যে','of'],w_own:['নিজের key-তে আজ','On your own keys today'],w_ownk:['আপনার key','Your keys'],w_tok:['আজ token','Tokens today'],w_reset:['নতুন দিন শুরু','Resets'],w_unl:['সীমাহীন','Unlimited'],
ch_model:['Model','Model'],ch_auto:['auto — যেটা চলে','auto — whichever works'],ch_clear:['নতুন চ্যাট','New chat'],ch_ph:['মেসেজ লিখুন… (Enter = পাঠান, Shift+Enter = নতুন লাইন)','Type a message… (Enter to send, Shift+Enter for a new line)'],ch_send:['পাঠান','Send'],ch_hello:['হাই! এখানে লিখলে hub নিজেই একটা free key বেছে নিয়ে উত্তর আনবে। প্রতিটি মেসেজ আপনার ওয়ালেট থেকে ১টা request।','Hi! Type here and the hub picks a free key to answer. Each message uses 1 request from your wallet.'],
src_own:['নিজের key','own key'],src_pool:['pool','pool'],
pw_h:['পাসওয়ার্ড বদলান','Change password'],pw_old:['বর্তমান পাসওয়ার্ড','Current password'],pw_new:['নতুন পাসওয়ার্ড (কমপক্ষে ১০)','New password (min 10)'],
checked:['যাচাই শেষ','Check finished'],err_net:['সার্ভারের সাথে যোগাযোগ হয়নি','Could not reach the server']
};
/* ---------- icons: one consistent line set instead of emoji ---------- */
const ICO={dash:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14.5 8.5l2 2"/>',
users:'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4.2a4 4 0 0 1 0 7.6M22 21a7 7 0 0 0-4-6.3"/>',
chat:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
plug:'<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>',
cpu:'<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
list:'<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
activity:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
wallet:'<path d="M20 7H5a2 2 0 0 1 0-4h13v4M3 5v14a2 2 0 0 0 2 2h15V7"/><path d="M16 14h.01"/>',
plusc:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',plus:'<path d="M12 5v14M5 12h14"/>',
lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',refresh:'<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8M21 3v5h-5"/>',
download:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
check:'<path d="M20 6 9 17l-5-5"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
voice:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',text:'<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
embed:'<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',bolt:'<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',trend:'<path d="m3 17 6-6 4 4 8-8M14 7h7v7"/>',
bot:'<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 4v4M9 13v2M15 13v2"/>',
alert:'<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',pause:'<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',play:'<path d="M7 4v16l13-8z"/>'};
const I=(n,c='')=>`<svg class="ico ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]||''}</svg>`;
const TIP=k=>`<span class="tip" tabindex="0" aria-label="${esc(t(k))}" data-tip="${esc(t(k))}">${I('info')}</span>`;
const SD=(tone,txt)=>`<span class="sdot ${tone}"></span>${txt}`;  // status dot + words
const KIND=k=>k==='tts'?I('voice')+' Voice':k==='embed'?I('embed')+' Embedding':I('text')+' Text';
let LANG=localStorage.getItem('hubLang')||'bn';const t=k=>(TX[k]||[k,k])[LANG==='bn'?0:1];
let S=null,ME=null,TAB=localStorage.getItem('hubTab')||'over',DOWN=false,BUSY=false,SNIP=localStorage.getItem('hubSnip')||'tools';
let CHAT=JSON.parse(sessionStorage.getItem('hubChat')||'[]'),CHATM=localStorage.getItem('hubChatModel')||'auto',SENDING=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n||0).toLocaleString();
function dur(s){s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'h '+m+'m':m>=5?m+'m':m?m+'m '+(s%60)+'s':s+'s'}
const ts=x=>typeof x==='string'?new Date(x).getTime()/1000:x;
function clock(x){return new Date(ts(x)*1000).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}
function ago(x){return x?dur(Date.now()/1000-x)+' '+t('ago'):t('never')}
async function api(p,b){try{const r=await fetch(p,{method:b?'POST':'GET',headers:{'Content-Type':'application/json'},body:b?JSON.stringify(b):undefined});let d={};try{d=await r.json()}catch(e){}DOWN=false;return{ok:r.ok,s:r.status,d}}catch(e){DOWN=true;return{ok:false,s:0,d:{error:t('err_net')}}}}
function toast(m,k){const e=document.createElement('div');e.className='toast '+(k||'');e.textContent=m;$('#toasts').appendChild(e);setTimeout(()=>e.remove(),3800)}
async function copy(txt){try{await navigator.clipboard.writeText(txt)}catch(e){const a=document.createElement('textarea');a.value=txt;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove()}toast(t('copied'),'good')}
const dlg=$('#dlg');
function modal(title,body,buttons,wide){dlg.className=wide?'wide':'';dlg.innerHTML=`<div class="dh">${title}</div><div class="db">${body}</div><div class="df">${buttons||''}</div>`;if(!dlg.open)dlg.showModal();const f=dlg.querySelector('input:not([type=checkbox]),select');if(f)f.focus()}
function closeModal(){if(dlg.open)dlg.close()}
dlg.addEventListener('click',e=>{if(e.target===dlg)closeModal()});
function setErr(m){let e=dlg.querySelector('.err');if(!e){e=document.createElement('div');e.className='err';dlg.querySelector('.db').appendChild(e)}e.textContent=m||''}
const isAdmin=()=>ME&&ME.role==='admin';
/* ---------- login ---------- */
function loginView(msg){$('#app').innerHTML=`<div class="auth"><div class="login card"><div class="logo">${I('key')}</div><h1>Gemini Key Hub</h1><div class="tag">${t('tag')}</div>
<label class="f">${t('user')}</label><input id="lu" autocomplete="username"><label class="f">${t('pass')}</label><input id="lp" type="password" autocomplete="current-password">
<div class="err" id="lerr">${esc(msg||'')}</div><button class="btn" style="width:100%;justify-content:center;margin-top:14px;padding:11px" id="dologin">${t('signin')}</button>
<div class="hint" style="text-align:center;margin-top:12px">${t('noacc')}</div><div class="secure"><span>${I('lock')}${t('sec1')}</span><span>${I('shield')}${t('sec2')}</span><span>${I('users')}${t('sec3')}</span></div><div style="text-align:center;margin-top:12px"><button class="btn sec sm" id="lang">বাংলা / EN</button></div></div></div>`;
$('#lu').focus();const go=async()=>{const b=$('#dologin');b.disabled=true;const r=await api('/api/login',{username:$('#lu').value,password:$('#lp').value});b.disabled=false;if(r.ok)await boot();else $('#lerr').textContent=r.d.error||''};
$('#dologin').onclick=go;$('#lp').addEventListener('keydown',e=>{if(e.key==='Enter')go()})}
/* ---------- shell ---------- */
function tabs(){return isAdmin()?[['over','t_over','dash'],['keys','t_keys','key'],['users','t_users','users'],['chat','t_chat','chat'],['connect','t_connect','plug'],['models','t_models','cpu'],['reqlog','t_logs','list'],['log','t_log','activity']]
:[['over','t_wallet','wallet'],['chat','t_chat','chat'],['connect','t_connect','plug'],['give','t_give','plusc']]}
function shell(){const T=tabs();if(!T.some(x=>x[0]===TAB))TAB=T[0][0];const cur=T.find(x=>x[0]===TAB);
$('#app').innerHTML=`<div class="layout"><aside class="side"><div class="brand"><div class="logo">${I('key')}</div><div><b>Gemini Key Hub</b><span class="live"><span class="dot ${DOWN?'off':''}"></span><span id="livetx">${DOWN?t('down'):t('live')}</span></span></div></div>
<nav class="snav">${T.map(x=>`<button data-tab="${x[0]}" class="${TAB===x[0]?'on':''}"><span class="i">${I(x[2])}</span>${t(x[1])}</button>`).join('')}</nav>
<div class="sfoot"><span class="who-me"><i>${esc(ME.username[0].toUpperCase())}</i>${esc(ME.username)}${isAdmin()?' · admin':''}</span><div class="row"><button class="btn sec sm" id="lang" title="Language">${I('globe')} বাংলা / EN</button><button class="btn sec sm icon" data-a="pw" title="${t('pw_h')}" aria-label="${t('pw_h')}">${I('lock')}</button><button class="btn sec sm icon" data-a="logout" title="${t('logout')}" aria-label="${t('logout')}">${I('logout')}</button></div></div></aside>
<div class="content"><div class="ptitle"><div><h2>${t(cur[1])}</h2></div></div><main id="main"></main></div></div>`;draw(true)}
function draw(force){if(!S||!ME||!$('#main'))return;const d=document.querySelector('.dot');if(d){d.classList.toggle('off',DOWN);$('#livetx').textContent=DOWN?t('down'):t('live')}
if(TAB==='chat'&&!force)return; // never wipe the chat while someone is typing
const f={reqlog:reqLogTab,over:isAdmin()?overAdmin:walletTab,keys:keysTab,users:usersTab,chat:chatTab,connect:connectTab,models:modelsTab,log:logTab,give:giveTab}[TAB];const fe=document.activeElement,fid=fe&&fe.id&&$('#main').contains(fe)?fe.id:null,sel=fid&&fe.selectionStart!=null?[fe.selectionStart,fe.selectionEnd]:null;
$('#main').innerHTML=force?`<div class="page">${f()}</div>`:f();if(TAB==='chat')chatAfter();
if(force)countUp();if(fid){const x=document.getElementById(fid);if(x){x.focus();if(sel)try{x.setSelectionRange(...sel)}catch{}}}} // a refresh never steals the cursor
/* ---------- admin overview ---------- */
// a key's remaining share today across the models whose daily limit is known
function keyLeft(id,mods,A){let lim=0,used=0;for(const m of mods){if(!m.rpd)continue;const r=(A.status[m.name]||[]).find(x=>x.key_id===id);if(!r)continue;lim+=m.rpd;used+=dayOut(r)?m.rpd:Math.min(r.used||0,m.rpd)}
if(!lim)return '';const p=Math.round(100-used/lim*100);return ` · <strong class="${p<=15?'lowp':''}">${p}%</strong> ${t('u_left')}`}
// Plain answer to "which key can I use now": per key, green model chips that work now, red ones used up with a countdown
function keyStatusCard(A,mods){const n=Date.now()/1000;const short=s=>s.replace(/^gemini-/,'');
let cnt=[0,0,0];
const tiles=A.profiles.map(k=>{const cs=mods.map(m=>({m,r:(A.status[m.name]||[]).find(x=>x.key_id===k.id)})).filter(x=>x.r);
const okc=cs.filter(x=>x.r.state==='available'||x.r.state==='in_use'),bad=cs.filter(x=>x.r.state==='cooling');
const lvl=!okc.length?2:bad.length?1:0;cnt[lvl]++;
const pill=[`<span class="dotst ok" title="${t('ks_ok')}"></span>`,`<span class="dotst wait" title="${t('ks_part')}"></span>`,`<span class="dotst bad" title="${t('ks_no')}"></span>`][lvl];
const out=bad.map(x=>`<span class="kchip bad">${esc(short(x.m.name))} · <span class="cd" data-u="${x.r.until}">${dur(x.r.until-n)}</span></span>`).join('');
return {lvl,h:`<div class="ktile l${lvl}"><div class="kt1">${pill}<b>${esc(k.label||'Key')}</b><span class="mono mu">…${esc(k.tail)}</span></div><div class="kt2">${t('u_today')} <strong>${num(k.today||0)}</strong>${keyLeft(k.id,mods,A)}</div>${out?`<div class="kchips">${out}</div>`:''}</div>`}}).sort((a,b)=>b.lvl-a.lvl).map(x=>x.h).join('');
const sum=`<span class="tally">${SD('ok',cnt[0]+' '+t('ks_sum'))}</span>${cnt[1]?`<span class="tally">${SD('wait',cnt[1]+' '+t('ks_issue'))}</span>`:''}${cnt[2]?`<span class="tally">${SD('bad',cnt[2]+' '+t('ks_down'))}</span>`:''}`;
return `<div class="card"><div class="h"><b>${t('ks_h')}</b>${TIP('ks_help')}<span class="sp"></span>${sum}</div><div class="ktiles">${tiles}</div></div>`}
// one tile per model: how many keys can serve it now, how much of today's limit is left across all keys, when the next one comes back
function modelSummaryCard(A,mods){const n=Date.now()/1000;
const tiles=mods.map(m=>{const rs=(A.status[m.name]||[]).filter(r=>r.state!=='rejected'&&r.state!=='off'&&r.state!=='model_off');
const ready=rs.filter(r=>r.state==='available'||r.state==='in_use').length,cool=rs.filter(r=>r.state==='cooling');
const lim=m.rpd?m.rpd*rs.length:0,used=rs.reduce((a,r)=>a+(dayOut(r)?(m.rpd||0):Math.min(r.used||0,m.rpd||1e9)),0);
const pct=lim?Math.min(100,used/lim*100):0,left=lim?Math.max(0,lim-used):null;
const next=cool.length?Math.min(...cool.map(r=>r.until)):null;
const icon=I(m.kind==='tts'?'voice':m.kind==='embed'?'embed':'text'),tone=!ready?'bad':cool.length?'wait':'ok';
return `<div class="mtile ${tone}"><div class="mt1"><span>${icon}</span><b title="${esc(m.name)}">${esc(m.name.replace(/^gemini-/,''))}</b></div>
<div class="mt2"><span class="big">${ready}</span><span class="mu">/ ${rs.length} ${t('ms_ready')}</span></div>
${lim?`<div class="bar ${pct>=85?'hot':''}"><i style="width:${pct}%"></i></div><div class="mt3"><span><b>${num(left)}</b> ${t('ms_left')}</span><span class="mu">${num(used)} / ${num(lim)}</span></div>`:`<div class="mt3 mu">${num(rs.reduce((a,r)=>a+(r.used||0),0))} ${t('ms_used')}</div>`}
<div class="mt4">${next?`${I('clock')} ${t('ms_back')} <span class="cd" data-u="${next}">${dur(next-n)}</span> (${clock(next)})`:''}</div></div>`}).join('');
return `<div class="card"><div class="h"><b>${t('ms_h')}</b><span class="sp"></span><span class="meta">${I('clock')}${t('u_reset')} ${clock(new Date(A.count_reset_at).getTime()/1000)}</span><button class="btn sec" id="probe" title="${esc(t('checkhelp'))}">${I('refresh')}${t('check')}</button></div><div class="mtiles">${tiles}</div></div>`}
// Google said the day's limit is used up: that beats the hub's own count
const dayOut=r=>r.state==='cooling'&&(r.reason==='quota_day'||r.reason==='rpd');
function useBar(r){if(r.used===undefined)return '';const lim=r.rpd||0,pct=lim?(dayOut(r)?100:Math.min(100,r.used/lim*100)):0;
const pl=lim?Math.max(0,Math.round(100-pct)):null;
return `<div class="use"><span><b>${num(r.used)}</b>${lim?' / '+num(lim):''} ${t('u_today')}${lim?` · <b class="${pl<=15?'lowp':''}">${pl}%</b> ${t('u_left')}`:''}</span>${lim?`<div class="bar ${pct>=85?'hot':''}"><i style="width:${pct}%"></i></div>`:''}</div>`}
function cell(r){return cellState(r)+useBar(r)}
function cellState(r){const n=Date.now()/1000;
if(r.state==='available')return `<span class="chip ok">${t('ready')}<small>${r.position===1?'#1 '+t('next'):'#'+r.position}</small></span>`;
if(r.state==='in_use')return `<span class="chip use">${t('inuse')} · ${esc(r.lease.agent)}<small>${t('expires')} <span class="cd" data-u="${r.lease.expires_at}">${dur(r.lease.expires_at-n)}</span></small></span>`;
if(r.state==='cooling')return `<span class="chip wait">${t('usedup')}<small>${t('back')} <span class="cd" data-u="${r.until}">${dur(r.until-n)}</span> · ${clock(r.until)}</small></span>`;
if(r.state==='rejected')return `<span class="chip bad">${t('rejected')}</span>`;
if(r.state==='model_off')return `<span class="chip off">${t('unavail')}</span>`;
return `<span class="chip off">${t('off')}</span>`}
function overAdmin(){const A=S.admin,mods=A.models.filter(m=>m.enabled),ids=A.profiles.map(p=>p.id);
let ready=0,inuse=0;for(const id of ids){const cs=mods.map(m=>(A.status[m.name]||[]).find(r=>r.key_id===id)).filter(Boolean);if(cs.some(c=>c.state==='in_use'))inuse++;else if(cs.some(c=>c.state==='available'))ready++}
const today=S.usage.reduce((a,u)=>a+u.today_requests+u.today_own,0);
const st=`<div class="grid stats"><div class="card stat ac"><div class="ic">${I('key')}</div><div><div class="n">${ids.length}</div><div class="l">${t('s_keys')}</div></div></div><div class="card stat ok"><div class="ic">${I('check')}</div><div><div class="n">${ready}</div><div class="l">${t('s_ready')}</div></div></div><div class="card stat inu"><div class="ic">${I('bolt')}</div><div><div class="n">${inuse}</div><div class="l">${t('s_use')}</div></div></div><div class="card stat wait"><div class="ic">${I('trend')}</div><div><div class="n">${num(today)}</div><div class="l">${t('s_req')}</div></div></div></div>`;
const ks=keyStatusCard(A,mods);
if(!ids.length)return st+`<div class="card empty"><div class="big">${I('key')}</div><h3>${t('e_title')}</h3><p>${t('e_text')}</p><button class="btn" data-a="add">${t('add')}</button></div>`;
const head=`<tr><th>Key</th>${mods.map(m=>`<th>${esc(m.name)}<div class="small mu" style="font-weight:400">${m.kind==='tts'?'voice':m.kind==='embed'?'embed':'text'} · ${m.rpd?t('u_lim')+' '+num(m.rpd)+t('u_perday'):t('u_limunk')}</div></th>`).join('')}</tr>`;
const rows=A.profiles.map(k=>`<tr><td class="key"><b>${esc(k.label||'—')} ${k.owner?`<span class="pill ${k.shared?'ac':'off'}">${esc(k.owner)} · ${k.shared?t('shared'):t('private')}</span>`:''}</b><span class="who">${k.gmail?esc(k.gmail)+' · ':''}…${esc(k.tail)}</span><div class="kstat">${t('u_today')} <strong>${num(k.today||0)}</strong>${keyLeft(k.id,mods,A)}</div></td>${mods.map(m=>{const r=(A.status[m.name]||[]).find(x=>x.key_id===k.id);return `<td>${r?cell(r):''}</td>`}).join('')}</tr>`).join('');
const nx=`<tr class="next"><td><b>${t('nextup')}</b></td>${mods.map(m=>{const r=(A.status[m.name]||[]).find(x=>x.state==='available'&&x.position===1);return `<td>${r?esc((r.label||'—')+' …'+r.tail):'<span class="mu">—</span>'}</td>`}).join('')}</tr>`;
const grid=SHOWGRID?`<div class="scroll" style="margin-top:10px"><table>${head}${rows}${nx}</table></div>
<div class="legend"><span><span class="pill ok">Ready</span> ${t('lg_ready')}</span><span><span class="pill use">${t('inuse')}</span> ${t('lg_use')}</span><span><span class="pill wait">${t('usedup')}</span> ${t('lg_wait')}</span></div>`:'';
return st+modelSummaryCard(A,mods)+ks+(SHOWGRID?`<div class="card"><div class="h"><b>${t('grid')}</b>${TIP('grid_help')}<span class="sp"></span><button class="btn ghost sm" data-a="grid">${t('g_hide')}</button></div>${grid}</div>`:`<button class="linkbtn" data-a="grid">${t('g_show')}</button>`)}
/* ---------- wallet (user) ---------- */
function walletCard(){const W=S.wallet,unl=W.pool_limit===null,pct=unl||!W.pool_limit?0:Math.min(100,W.pool_used/W.pool_limit*100);
return `<div class="card wallet"><div class="mu small">${t('w_left')}</div><div class="big">${unl?t('w_unl'):num(W.pool_left)}</div>${unl?'':`<div class="mu small" style="margin:6px 0 8px">${num(W.pool_used)} / ${num(W.pool_limit)} ${t('requests')}</div><div class="bar"><i style="width:${pct}%"></i></div>`}
<div class="wrow"><div><span class="mu small">${t('w_own')}</span><b>${num(W.own_used)}</b></div><div><span class="mu small">${t('w_ownk')}</span><b>${num(W.own_keys)}</b></div><div><span class="mu small">${t('w_tok')}</span><b>${num(W.tokens_today)}</b></div><div><span class="mu small">${t('w_reset')}</span><b>${clock(W.resets_at)}</b></div></div></div>`}
function availCard(){const av=S.availability.models.map(m=>`<div class="log"><span class="ic"><span class="sdot ${m.working?'ok':'wait'}"></span></span><div><span class="mono">${esc(m.name)}</span> <span class="mu small">${m.kind==='tts'?'voice':'text'} · ${m.ready}/${m.total}</span></div><span class="tm">${m.working?t('av_ok'):(m.next_available_at?t('av_back')+' '+clock(m.next_available_at):t('av_no'))}</span></div>`).join('');
return `<div class="card"><div class="h"><b>${t('av_h')}</b></div>${av||'<span class="mu">—</span>'}</div>`}
function walletTab(){return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">${walletCard()}${availCard()}</div>`+detailCards(S.my_detail,false)}
function detailCards(D,full){const row=(l,r)=>`<div class="log"><div>${l}</div><span class="tm">${num(r.requests)} ${t('requests')} · ${num(r.tokens)} ${t('tokens')}</span></div>`;
const byk=D.by_key.length?D.by_key.map(r=>row(full?`<b>${esc(r.label||'—')}</b> <span class="who">${esc(r.gmail)} · …${esc(r.tail)}</span>`:`key <span class="mono">…${esc(r.tail)}</span>`,r)).join(''):`<span class="mu">—</span>`;
const bym=D.by_model.length?D.by_model.map(r=>row(`<span class="mono">${esc(r.model)}</span>`,r)).join(''):`<span class="mu">—</span>`;
const byd=D.by_day.length?D.by_day.map(r=>row(esc(r.day),r)).join(''):`<span class="mu">—</span>`;
return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-top:14px"><div class="card"><div class="h"><b>${t('u_bykey')}</b></div>${byk}</div><div class="card"><div class="h"><b>${t('u_bymodel')}</b></div>${bym}</div><div class="card"><div class="h"><b>${t('u_byday')}</b></div>${byd}</div></div>`}
/* ---------- keys (admin) ---------- */
function keysTab(){const P=S.admin.profiles;const q=KQ.trim().toLowerCase();const F=q?P.filter(p=>[p.label,p.gmail,p.tail,p.owner].join(' ').toLowerCase().includes(q)):P;const list=!P.length?null:!F.length?`<div class="empty" style="padding:20px"><h3>${t('kq_none')}</h3></div>`:F.map(p=>{const st=p.status==='rejected'?`<span class="pill bad">${t('rejected')}</span>`:!p.enabled?`<span class="pill off">${t('off')}</span>`:'<span class="pill ok">OK</span>';
return `<div class="kc"><div class="av">${esc((p.label||p.gmail||'?').trim()[0].toUpperCase())}</div><div class="info"><b>${esc(p.label||'—')} ${st} ${p.owner?`<span class="pill ${p.shared?'ac':'off'}">${t('owner')} ${esc(p.owner)} · ${p.shared?t('shared'):t('private')}</span>`:''}</b><span class="who">${esc(p.gmail)} · <span class="mono">•••• ${esc(p.tail)}</span> · ${ago(p.last_used_at)}</span></div>
<div class="acts"><button class="btn ghost sm" data-a="edit" data-id="${p.id}">${t('edit')}</button><button class="btn ghost sm" data-a="rekey" data-id="${p.id}">${t('rekey')}</button><button class="btn ghost sm" data-a="tog" data-id="${p.id}" data-v="${p.enabled?0:1}">${p.enabled?t('turnoff'):t('turnon')}</button><button class="btn ghost sm d" data-a="del" data-id="${p.id}">${t('del')}</button></div></div>`}).join('');if(list===null)return `<div class="card"><div class="h"><b>${t('keys_h')} (0)</b>${TIP('keys_help')}<span class="sp"></span><button class="btn sec" data-a="bulk">${t('bulk')}</button><button class="btn" data-a="add">${t('add')}</button></div><div class="empty"><div class="big">${I('key')}</div><h3>${t('e_title')}</h3><p>${t('e_text')}</p></div></div>`;
return `<div class="card"><div class="h"><b>${t('keys_h')} (${q?F.length+' / ':''}${P.length})</b><span class="sp"></span><button class="btn sec" data-a="bulk">${t('bulk')}</button><button class="btn" data-a="add">${t('add')}</button></div>${P.length>4?`<input id="kq" class="search" type="search" autocomplete="off" placeholder="${t('kq_ph')}" value="${esc(KQ)}">`:''}<div id="klist">${list}</div></div>`}
function keyForm(p){return `<label class="f">${t('m_gmail')}</label><input id="fG" type="email" value="${esc(p?p.gmail:'')}" placeholder="name@gmail.com" autocomplete="off"><div class="hint">${t('m_gmail_h')}</div><label class="f">${t('m_label')}</label><input id="fL" value="${esc(p?p.label:'')}" autocomplete="off">`}
function keyField(){return `<label class="f">${t('m_key')}</label><div class="inp"><input id="fK" type="password" class="mono" autocomplete="off" spellcheck="false" placeholder="AIza… / AQ.…"><button type="button" class="btn sec sm" data-a="eye">${t('show')}</button></div><div class="hint">${t('m_key_h')}</div>`}
async function busy(btn,txt,fn){btn.disabled=true;const o=btn.textContent;btn.textContent=txt;try{await fn()}finally{btn.disabled=false;btn.textContent=o}}
/* ---------- users (admin) ---------- */
function usersTab(){const U=S.usage;const rows=U.map(u=>{const adm=u.role==='admin',pct=!adm&&u.daily_limit?Math.min(100,u.today_requests/u.daily_limit*100):0;return `<tr><td><div style="display:flex;gap:10px;align-items:center"><div class="av" style="width:32px;height:32px;border-radius:10px">${esc(u.username[0].toUpperCase())}</div><div><b>${esc(u.username)}</b> ${adm?'<span class="pill ac">admin</span>':''}${u.enabled?'':` <span class="pill off">${t('off')}</span>`}</div></div></td>
<td style="min-width:120px">${num(u.today_requests)}${adm?'':' / '+num(u.daily_limit)}${adm?'':`<div class="bar ${pct>=90?'hot':''}" style="margin-top:5px"><i style="width:${pct}%"></i></div>`}</td><td>${num(u.today_own)}</td><td>${num(u.total_requests)}</td><td class="mu">${ago(u.last_used)}</td>
<td><div class="racts"><button class="btn ghost sm" data-a="udetail" data-id="${u.id}">${t('u_detail')}</button> ${adm?'':`<button class="btn ghost sm" data-a="ulimit" data-id="${u.id}">${t('u_limit')}</button> `}<button class="btn ghost sm" data-a="upw" data-id="${u.id}" title="${t('u_pwreset')}" aria-label="${t('u_pwreset')}">${I('lock')}</button> ${u.id===ME.id?'':`<button class="btn ghost sm" data-a="utog" data-id="${u.id}" data-v="${u.enabled?0:1}">${u.enabled?t('turnoff'):t('turnon')}</button> <button class="btn ghost sm d" data-a="udel" data-id="${u.id}">${t('del')}</button>`}</div></td></tr>`}).join('');
return `<div class="card"><div class="h"><b>${t('u_h')} (${U.length})</b>${TIP('uu_help')}<span class="sp"></span><a class="btn sec" href="/api/usage/csv?days=30" download>${I('download')}${t('csv')}</a><button class="btn" data-a="uadd">${t('u_add')}</button></div><div class="scroll"><table><tr><th>${t('user')}</th><th>${t('u_pool')}</th><th>${t('u_own')}</th><th>${t('u_treq')}</th><th>${t('u_last')}</th><th></th></tr>${rows}</table></div></div>`}
/* ---------- connect (API keys + snippets) ---------- */
function tkPills(k){const exp=k.expires_at&&new Date(k.expires_at)<new Date();return (!k.enabled?` <span class="pill bad">${t('tk_paused')}</span>`:'')+(exp?` <span class="pill bad">${t('tk_expired')}</span>`:'')}
function tkSummary(k){const p=[];p.push(`${t('tk_today')} ${num(k.today||0)}${k.daily_limit?' / '+num(k.daily_limit):''}`);if(k.rpm_limit)p.push(k.rpm_limit+'/min');if(k.kinds)p.push(k.kinds.split(',').map(x=>t('tk_k_'+x)).join('+'));if(k.max_output)p.push('≤'+num(k.max_output)+' tok');if(k.allowed_ips)p.push('IP lock');if(k.guard_ips)p.push(`${k.ips_today||0}/${k.guard_ips} ${t('tk_ipsn')}`);if(k.expires_at)p.push(t('tk_until')+' '+new Date(k.expires_at).toLocaleDateString());return ' · '+p.map(esc).join(' · ')}
function tkForm(k){k=k||{};const kd=(k.kinds||'').split(',');const v=(x)=>x?x:'';const days=k.expires_at?Math.max(1,Math.ceil((new Date(k.expires_at)-Date.now())/864e5)):'';
return `<label class="f">${t('tk_name')}</label><input id="tN" autocomplete="off" placeholder="website-chatbot" value="${esc(k.name||'')}">
<div class="hint" style="margin:12px 0 4px"><b>${t('tk_rules_h')}</b> <button class="btn ghost sm" type="button" data-a="tkpreset">${t('tk_preset')}</button></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 12px">
<div><label class="f">${t('tk_dl')}</label><input id="tD" type="number" min="0" value="${v(k.daily_limit)}" placeholder="0"></div>
<div><label class="f">${t('tk_rpm')}</label><input id="tR" type="number" min="0" value="${v(k.rpm_limit)}" placeholder="0"></div>
<div><label class="f">${t('tk_mo')}</label><input id="tO" type="number" min="0" value="${v(k.max_output)}" placeholder="0"></div>
<div><label class="f">${t('tk_exp')}</label><input id="tE" type="number" min="0" value="${days}" placeholder="0"></div></div>
<label class="f" style="margin-top:8px">${t('tk_kinds')}</label><div style="display:flex;gap:14px;flex-wrap:wrap">${['text','tts','embed'].map(x=>`<label class="chk"><input type="checkbox" class="tK" value="${x}" ${kd.includes(x)?'checked':''}> ${t('tk_k_'+x)}</label>`).join('')}</div>
<label class="f" style="margin-top:8px">${t('tk_ips')} ${TIP('tk_noip_hint')}</label><input id="tI" autocomplete="off" placeholder="203.0.113.7" value="${esc(k.allowed_ips||'')}">
<label class="f" style="margin-top:8px">${t('tk_guard')}</label><input id="tG" type="number" min="0" value="${v(k.guard_ips)}" placeholder="0">`}
function tkData(){return{name:$('#tN').value,daily_limit:$('#tD').value,rpm_limit:$('#tR').value,max_output:$('#tO').value,expires_days:$('#tE').value||0,kinds:[...document.querySelectorAll('.tK:checked')].map(x=>x.value),allowed_ips:$('#tI').value,guard_ips:$('#tG').value}}
function connectTab(){const T=isAdmin()?S.admin.tokens:S.tokens;const list=T.length?T.map(k=>`<div class="kc"><div class="av">${I('bot')}</div><div class="info"><b>${esc(k.name)} ${k.username&&isAdmin()?`<span class="pill ac">${esc(k.username)}</span>`:''}</b>${tkPills(k)}</b><span class="who"><span class="mono">hub_…${esc(k.tail)}</span> · ${t('tk_seen')}: ${k.last_used_at?ago(k.last_used_at):t('never')}${tkSummary(k)}</span>${k.paused_reason?`<span class="who" style="color:var(--bad)">${I('alert')} ${esc(k.paused_reason)}</span>`:''}</div><div class="acts"><button class="btn ghost sm" data-a="tkrules" data-id="${k.id}">${I('shield')}${t('tk_rules')}</button> ${k.enabled?`<button class="btn ghost sm" data-a="tkpause" data-id="${k.id}">${t('tk_pause')}</button>`:`<button class="btn ghost sm" data-a="tkresume" data-id="${k.id}">${t('tk_resume')}</button>`} <button class="btn ghost sm" data-a="tkrotate" data-id="${k.id}">${I('refresh')}${t('tk_rotate')}</button> <button class="btn ghost sm d" data-a="deltk" data-id="${k.id}">${t('del')}</button></div></div>`).join(''):`<div class="empty" style="padding:20px"><div class="big">${I('bot')}</div><h3>${t('tk_none')}</h3></div>`;
const S2=[['tools',t('cn_tools')],['openai','OpenAI SDK / CLI'],['gemini','Gemini SDK / CLI'],['curl','curl'],['agent',t('cn_agent')]];
return `<div class="card"><div class="h"><b>${t('tk_h')} (${T.length})</b>${TIP('tk_help')}<span class="sp"></span><button class="btn" data-a="addtk">${t('tk_add')}</button></div>${list}</div>
<div class="card" style="margin-top:14px"><div class="h"><b>${t('cn_h')}</b>${TIP('cn_help')}</div><div class="seg">${S2.map(x=>`<button data-snip="${x[0]}" class="${SNIP===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>
<div class="copyrow" style="margin-top:10px"><pre id="snip">${esc(snippet(SNIP,'YOUR_HUB_KEY'))}</pre><button class="btn sec sm" data-a="copysnip">${t('copy')}</button></div></div>`}
function snippet(kind,tok){const B=S.base_url;
if(kind==='tools')return `# Your hub key works like a Gemini / OpenAI key in AI apps.
# Pick the provider type the app offers and fill in these 3 fields:

## Option A - "OpenAI compatible" / "Custom OpenAI" provider
#   (Cursor, Cline, Roo Code, Continue, LibreChat, Open WebUI, n8n, Flowise, aider ...)
Base URL : ${B}/v1
API key  : ${tok}
Model    : auto        (or any name - the hub answers with a model that works)

## Option B - "Gemini" / "Google AI" provider with a custom endpoint
Base URL : ${B}
API key  : ${tok}
Model    : any gemini-... name

## Gemini CLI and Google's SDKs (environment variables)
export GEMINI_API_KEY="${tok}"
export GOOGLE_GEMINI_BASE_URL="${B}"

# If the app only allows a fixed Google address, it cannot use the hub.`;
const m=(S.availability.models.find(x=>x.kind!=='tts'&&x.working)||S.availability.models.find(x=>x.kind!=='tts')||{name:'gemini-3.1-flash-lite'}).name;
if(kind==='openai')return `# Any tool that speaks the OpenAI API (agents, CLIs, SDKs):\nexport OPENAI_BASE_URL="${B}/v1"\nexport OPENAI_API_KEY="${tok}"\n# model: "auto" = the hub tries every model until one works\n\n# Python\nfrom openai import OpenAI\nclient = OpenAI(base_url="${B}/v1", api_key="${tok}")\nr = client.chat.completions.create(model="auto", messages=[{"role": "user", "content": "Hello"}])\nprint(r.choices[0].message.content)`;
if(kind==='gemini')return `# Gemini CLI / Google's SDK, pointed at the hub\nexport GEMINI_API_KEY="${tok}"\nexport GOOGLE_GEMINI_BASE_URL="${B}"\n\n# Python (pip install google-genai)\nfrom google import genai\nclient = genai.Client(api_key="${tok}", http_options={"base_url": "${B}"})\nr = client.models.generate_content(model="${m}", contents="Hello")\nprint(r.text)`;
if(kind==='curl')return `curl ${B}/v1/generate \\\n  -H "Authorization: Bearer ${tok}" -H "Content-Type: application/json" \\\n  -d '{"models": ["${m}"], "body": {"contents": [{"parts": [{"text": "Hello"}]}]}}'\n\n# voiceover (text to speech) -> WAV file:\ncurl ${B}/v1/audio/speech -H "Authorization: Bearer ${tok}" -H "Content-Type: application/json" \\\n  -d '{"input": "আজকের খবর", "voice": "Kore"}' -o voice.wav\n\n# what works right now + your wallet:\ncurl ${B}/v1/status -H "Authorization: Bearer ${tok}"`;
return `Use my Gemini Key Hub for any Gemini / LLM calls.\nFirst read the guide: ${B}/v1/help\nMy hub API key is in the environment variable HUB_API_KEY (never print it).\nBefore a task, call ${B}/v1/status to see which models work right now;\nif a call returns 503, switch to one of the "alternatives" it lists.`}
/* ---------- models (admin) ---------- */
function modelsTab(){const M=S.admin.models;return `<div class="card"><div class="h"><b>${t('md_h')}</b>${TIP('md_help')}<span class="sp"></span><button class="btn sec" data-a="disc">${t('disc')}</button><button class="btn" data-a="addm">${t('md_add')}</button></div><div class="scroll"><table><tr><th>Model</th><th>${t('md_kind')}</th><th>rpd</th><th>rpm</th><th></th></tr>${M.map(m=>`<tr><td><span class="mono">${esc(m.name)}</span> ${m.enabled?'':`<span class="pill off">${t('off')}</span>`}</td><td class="kind">${KIND(m.kind)}</td><td>${m.rpd||`<span class="mu">${t('unknown')}</span>`}</td><td>${m.rpm||`<span class="mu">${t('unknown')}</span>`}</td><td style="text-align:right;white-space:nowrap"><button class="btn ghost sm" data-a="editm" data-n="${esc(m.name)}">${t('edit')}</button> <button class="btn ghost sm d" data-a="delm" data-n="${esc(m.name)}">${t('del')}</button></td></tr>`).join('')}</table></div></div>`}
function modelForm(m){return `<label class="f">${t('md_name')}</label><input id="mN" class="mono" value="${esc(m?m.name:'')}" ${m?'readonly':''} placeholder="gemini-…" autocomplete="off"><label class="f">${t('md_kind')}</label><select id="mK"><option value="text" ${m&&m.kind==='text'?'selected':''}>${t('md_text')}</option><option value="tts" ${m&&m.kind==='tts'?'selected':''}>${t('md_tts')}</option><option value="embed" ${m&&m.kind==='embed'?'selected':''}>${t('md_embed')}</option></select><label class="f">rpd</label><input id="mD" type="number" min="0" value="${m?m.rpd:0}"><label class="f">rpm</label><input id="mM" type="number" min="0" value="${m?m.rpm:0}"><label class="chk"><input id="mE" type="checkbox" ${!m||m.enabled?'checked':''}> ${t('md_on')}</label>`}
/* ---------- request log (admin) ---------- */
let LOGS=null,LOGERR=false,SHOWGRID=false,KQ='';
async function loadLogs(){const r=await api('/api/logs'+(LOGERR?'?errors=1':''));if(r.ok){LOGS=r.d.rows;if(TAB==='reqlog')draw(true)}}
function reqLogTab(){if(!LOGS){loadLogs();return `<div class="card"><span class="mu">…</span></div>`}
const pill=o=>o==='ok'?'ok':o.startsWith('quota')?'wait':o==='bad_request'?'off':'bad';
const rows=LOGS.map(x=>`<tr><td class="mu small" style="white-space:nowrap">${ago(x.ts)}</td><td><b>${esc(x.username||'—')}</b><div class="who">${esc(x.token_name||'web')}</div></td><td class="mono">${esc(x.model||'')}</td><td>${x.tail?esc((x.label||'')+' …'+x.tail):'—'}</td><td><span class="pill ${x.source==='own'?'ac':'off'}">${x.source==='own'?t('src_own'):t('src_pool')}</span></td><td><span class="pill ${pill(x.outcome)}">${esc(x.outcome)}</span></td><td>${num(x.total_tokens)}</td><td class="mu small">${(x.ms/1000).toFixed(1)}s</td></tr>`).join('');
return `<div class="card"><div class="h"><b>${t('lg_h')}</b><span class="sp"></span><div class="seg"><button data-a="lgall" class="${LOGERR?'':'on'}">${t('lg_all')}</button><button data-a="lgerr" class="${LOGERR?'on':''}">${t('lg_err')}</button></div></div>
${LOGS.length?`<div class="scroll"><table><tr><th></th><th>${t('user')}</th><th>Model</th><th>Key</th><th></th><th></th><th>${t('tokens')}</th><th></th></tr>${rows}</table></div>`:`<div class="empty"><div class="big">${I('list')}</div><h3>${t('lg_none')}</h3></div>`}</div>`}
/* ---------- activity ---------- */
function logTab(){const F={key_added:'ok',key_deleted:'off',key_replaced:'use',key_rejected:'bad',user_created:'ok',user_deleted:'off',quota_day:'wait',quota_minute:'wait',quota:'wait',model_missing:'bad',key_auto_paused:'bad',key_rotated:'use',limit_learned:'use'};
const L={key_added:'Key added',key_deleted:'Key deleted',key_replaced:'Key replaced',key_rejected:'Google rejected a key',user_created:'User created',user_deleted:'User deleted',quota_day:'Daily limit reached',quota_minute:'Per-minute limit reached',quota:'Limit reached',model_missing:'Model not available',project_check_skipped:'Same-project check could not run'};
const E=S.admin.events;return `<div class="card"><div class="h"><b>${t('log_h')}</b></div>${E.length?E.map(e=>`<div class="log"><span class="ic"><span class="sdot ${F[e.kind]||'off'}"></span></span><div><b>${esc(L[e.kind]||e.kind)}</b> <span class="mu small">${esc(e.detail)}</span></div><span class="tm">${ago(e.ts)}</span></div>`).join(''):`<span class="mu">${t('log_none')}</span>`}</div>`}
/* ---------- my keys (user) ---------- */
function giveTab(){const K=S.my_keys;return `<div class="card"><div class="h"><b>${t('g_h')}</b>${TIP('g_help')}<span class="sp"></span><button class="btn" data-a="cadd">${t('add')}</button></div>${K.length?K.map(k=>`<div class="kc"><div class="av">${esc((k.label||k.gmail)[0].toUpperCase())}</div><div class="info"><b>${esc(k.label||'—')} <span class="pill ${k.status==='ok'?'ok':'bad'}">${k.status==='ok'?'OK':t('rejected')}</span> <span class="pill ${k.shared?'ac':'off'}">${k.shared?t('shared'):t('private')}</span></b><span class="who">${esc(k.gmail)} · …${esc(k.tail)}</span></div><div class="acts"><button class="btn ghost sm" data-a="cshare" data-id="${k.id}" data-v="${k.shared?0:1}">${k.shared?t('share_off'):t('share_on')}</button><button class="btn ghost sm d" data-a="cdel" data-id="${k.id}">${t('del')}</button></div></div>`).join(''):`<div class="empty"><div class="big">${I('plusc')}</div><h3>${t('g_none')}</h3></div>`}</div>`}
/* ---------- chat ---------- */
function chatTab(){const ms=S.availability.models.filter(m=>m.kind!=='tts');
return `<div class="card chat"><div class="bar2"><span class="sp"></span><span class="mu small">${t('ch_model')}</span><select id="chm"><option value="auto">${t('ch_auto')}</option>${ms.map(m=>`<option value="${esc(m.name)}" ${CHATM===m.name?'selected':''}>${esc(m.name)}${m.working?'':' (busy)'}</option>`).join('')}</select><button class="btn sec sm" data-a="chclear">${t('ch_clear')}</button></div>
<div class="msgs" id="msgs"></div><div class="compose"><textarea id="chin" placeholder="${t('ch_ph')}"></textarea><button class="btn" id="chsend">${t('ch_send')}</button></div></div>`}
function chatMsgs(){const box=$('#msgs');if(!box)return;const items=CHAT.length?CHAT:[{role:'model',text:t('ch_hello'),hello:true}];
box.innerHTML=items.map(m=>m.role==='error'?`<div class="msg e">${esc(m.text)}</div>`:`<div class="msg ${m.role==='user'?'u':'m'}">${esc(m.text)}${m.meta?`<span class="meta">${esc(m.meta)}</span>`:''}</div>`).join('')+(SENDING?'<div class="msg m typing"><span></span><span></span><span></span></div>':'');box.scrollTop=box.scrollHeight}
function chatAfter(){chatMsgs();const sel=$('#chm');if(sel)sel.value=CHATM;const inp=$('#chin');if(!inp)return;inp.focus();
inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendChat()}});inp.addEventListener('input',()=>{inp.style.height='46px';inp.style.height=Math.min(160,inp.scrollHeight)+'px'});
$('#chsend').onclick=sendChat;sel.onchange=()=>{CHATM=sel.value;localStorage.setItem('hubChatModel',CHATM)}}
async function sendChat(){const inp=$('#chin');const text=inp.value.trim();if(!text||SENDING)return;inp.value='';inp.style.height='46px';
CHAT.push({role:'user',text});SENDING=true;chatMsgs();
const hist=CHAT.filter(m=>m.role==='user'||m.role==='model').slice(-30).map(m=>({role:m.role,text:m.text}));
const r=await api('/api/chat',{model:CHATM,messages:hist});SENDING=false;
if(r.ok){const h=r.d.hub||{};CHAT.push({role:'model',text:r.d.text||'(empty)',meta:`${h.model||''} · ${h.source==='own'?t('src_own'):t('src_pool')} · ${num(h.tokens)} ${t('tokens')}`})}
else{CHAT.push({role:'error',text:(r.d.error||'error')+(r.d.alternatives&&r.d.alternatives.length?' → '+r.d.alternatives.join(', '):'')})}
sessionStorage.setItem('hubChat',JSON.stringify(CHAT.slice(-60)));chatMsgs();refresh()}
/* ---------- data ---------- */
async function refresh(){if(!ME||BUSY||dlg.open)return;const r=await api('/api/state');if(r.s===401){ME=null;S=null;loginView();return}if(r.ok){S=r.d;ME=S.user}draw()}
async function boot(){const r=await api('/api/me');if(r.ok){ME=r.d.user;const s=await api('/api/state');if(s.ok)S=s.d;shell()}else loginView()}
const fired=new Set();
function tick(){const n=Date.now()/1000;let hit=false;document.querySelectorAll('.cd').forEach(e=>{const u=+e.dataset.u,left=u-n;e.textContent=dur(left);if(left<=0&&!fired.has(u)){fired.add(u);hit=true}});if(hit)setTimeout(refresh,1500)}
setInterval(tick,1000);setInterval(refresh,20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
/* ---------- actions ---------- */
document.addEventListener('click',async e=>{
const tb=e.target.closest('[data-tab]');if(tb){TAB=tb.dataset.tab;if(TAB==='reqlog')LOGS=null;localStorage.setItem('hubTab',TAB);shell();return}
const sn=e.target.closest('[data-snip]');if(sn){SNIP=sn.dataset.snip;localStorage.setItem('hubSnip',SNIP);draw(true);return}
if(e.target.id==='lang'){LANG=LANG==='bn'?'en':'bn';localStorage.setItem('hubLang',LANG);ME?shell():loginView();return}
if(e.target.id==='probe'){const b=e.target;b.disabled=true;BUSY=true;const P=S.admin.profiles;let good=0,lim=0,bad=0,fin=0;
b.textContent=`${t('checking')}…`;
// every key at once; each key checks its models in parallel on the server
await Promise.all(P.map(async p=>{const r=await api('/api/admin/keys.probe',{id:p.id});fin++;b.textContent=`${t('checking')} ${fin}/${P.length}…`;
if(r.ok)for(const x of r.d.results){if(x.outcome==='ok')good++;else if(x.outcome.startsWith('quota'))lim++;else if(x.outcome==='invalid_key')bad++}}));
BUSY=false;b.disabled=false;toast(`${t('checked')}: ${good} OK, ${lim} limit${bad?`, ${bad} rejected`:''}`,'good');refresh();return}
const a=e.target.closest('[data-a]');if(!a)return;const act=a.dataset.a,id=+a.dataset.id,P=S&&S.admin&&S.admin.profiles.find(p=>p.id===id);
const B=(c,l)=>`<button class="btn sec" data-a="cancel">${t('cancel')}</button><button class="btn ${c||''}" data-a="${l[0]}" ${l[2]||''}>${l[1]}</button>`;
const done=async(r,msg)=>{if(r.ok){closeModal();toast(msg||t('saved'),'good');await refresh()}else setErr(r.d.error)};
if(act==='logout'){await api('/api/logout',{});ME=null;S=null;CHAT=[];sessionStorage.removeItem('hubChat');loginView();return}
if(act==='cancel'){closeModal();return}
if(act==='lgall'||act==='lgerr'){LOGERR=act==='lgerr';LOGS=null;draw(true);return}
if(act==='bulk'){modal(t('bulk'),`<div class="hint">${t('bulk_h')}</div><textarea id="bk" class="mono" rows="8" style="margin-top:8px;height:auto" placeholder="AIza...\nAIza... voice-2\nname@gmail.com AQ.... scripts" spellcheck="false" autocomplete="off"></textarea><div id="bkout" class="small" style="margin-top:8px"></div>`,B('',['dobulk',t('bulk_go')]),true);return}
if(act==='dobulk'){const lines=$('#bk').value.split(/\n/).map(x=>x.trim()).filter(Boolean);const out=$('#bkout');a.disabled=true;BUSY=true;let okc=0;out.innerHTML='';
for(let i=0;i<lines.length;i++){const p=lines[i].split(/[\s,;]+/).filter(Boolean);const gm=p.find(x=>x.includes('@')),ky=p.find(x=>!x.includes('@')&&x.length>=20),lb=p.filter(x=>x!==gm&&x!==ky).join(' ');
a.textContent=`${i+1}/${lines.length}…`;const r=ky?await api('/api/admin/keys.add',{gmail:gm||'',key:ky,label:lb}):{ok:false,d:{error:'key?'}};if(r.ok)okc++;
out.innerHTML+=`<div class="bk ${r.ok?'ok':'bad'}">${I(r.ok?'check':'x')} ${esc(gm||lb||'')} ${ky?'…'+esc(ky.slice(-4)):''} ${r.ok?'':'— '+esc(r.d.error)}</div>`}
$('#bk').value='';a.disabled=false;BUSY=false;a.textContent=t('bulk_go');toast(`${t('bulk_done')}: ${okc}/${lines.length}`,'good');refresh();return}
if(act==='disc'){const r=await api('/api/admin/models.discover',{});if(!r.ok){toast(r.d.error,'bad');return}const have=new Set(S.admin.models.map(m=>m.name));
const L=r.d.models.filter(m=>!have.has(m.name)&&(m.methods.includes('generateContent')||m.methods.includes('embedContent')));
const kind=m=>/tts/.test(m.name)?'tts':m.methods.includes('embedContent')&&!m.methods.includes('generateContent')?'embed':'text';
modal(t('disc'),`<div class="hint">${t('disc_h')}</div>${L.map((m,i)=>`<label class="chk"><input type="checkbox" class="dm" data-n="${esc(m.name)}" data-k="${kind(m)}"> <span class="mono">${esc(m.name)}</span> <span class="pill off">${kind(m)}</span></label>`).join('')||'<p class="mu">—</p>'}`,B('',['dodisc',t('disc_add')]),true);return}
if(act==='dodisc'){const sel=[...document.querySelectorAll('.dm:checked')];a.disabled=true;for(const c of sel)await api('/api/admin/models.save',{name:c.dataset.n,kind:c.dataset.k,rpd:0,rpm:0,enabled:true});closeModal();toast(t('saved')+': '+sel.length,'good');refresh();return}
if(act==='eye'){const i=$('#fK');i.type=i.type==='password'?'text':'password';a.textContent=i.type==='password'?t('show'):t('hide');return}
if(act==='copysnip'){copy(snippet(SNIP,'YOUR_HUB_KEY'));return}
if(act==='copyval'){copy(a.dataset.v);return}
if(act==='chclear'){CHAT=[];sessionStorage.removeItem('hubChat');chatMsgs();return}
if(act==='pw'){modal(t('pw_h'),`<label class="f">${t('pw_old')}</label><input id="p1" type="password" autocomplete="current-password"><label class="f">${t('pw_new')}</label><input id="p2" type="password" autocomplete="new-password">`,B('',['dopw',t('save')]))}
if(act==='dopw')await busy(a,'…',async()=>done(await api('/api/password',{old:$('#p1').value,new:$('#p2').value})));
if(act==='add'){modal(t('m_add'),keyForm(null)+keyField(),B('',['doadd',t('verify')]))}
if(act==='cadd'){modal(t('m_add'),keyForm(null)+keyField()+`<label class="chk"><input id="fS" type="checkbox"> <span>${t('m_share')}<div class="hint">${t('m_share_h')}</div></span></label>`,B('',['docadd',t('verify')]))}
if(act==='doadd'||act==='docadd')await busy(a,t('verifying'),async()=>done(await api(act==='doadd'?'/api/admin/keys.add':'/api/contribute/add',{gmail:$('#fG').value,label:$('#fL').value,key:$('#fK').value,share:!!($('#fS')&&$('#fS').checked)}),t('added')));
if(act==='cshare'){const r=await api('/api/contribute/share',{id,shared:!!+a.dataset.v});toast(r.ok?t('saved'):r.d.error,r.ok?'good':'bad');refresh()}
if(act==='edit'){modal(t('m_edit'),keyForm(P),B('',['doedit',t('save'),`data-id="${id}"`]))}
if(act==='doedit')await busy(a,'…',async()=>done(await api('/api/admin/keys.update',{id,gmail:$('#fG').value,label:$('#fL').value})));
if(act==='rekey'){modal(t('m_rekey'),keyField(),B('',['dorekey',t('verify'),`data-id="${id}"`]))}
if(act==='dorekey')await busy(a,t('verifying'),async()=>done(await api('/api/admin/keys.replace',{id,key:$('#fK').value})));
if(act==='tog'){const r=await api('/api/admin/keys.update',{id,enabled:!!+a.dataset.v});if(!r.ok)toast(r.d.error,'bad');refresh()}
if(['del','cdel','udel','deltk'].includes(act)){modal(t('m_del'),`<p>${t('m_del_t')}</p>`,B('danger',['dodel',t('del'),`data-id="${id}" data-k="${act}"`]))}
if(act==='dodel'){const r=await api({del:'/api/admin/keys.delete',cdel:'/api/contribute/delete',udel:'/api/admin/users.delete',deltk:'/api/token/delete'}[a.dataset.k],{id});await done(r,t('deleted'))}
if(act==='uadd'){modal(t('u_add'),`<label class="f">${t('u_name')}</label><input id="uN" autocomplete="off"><label class="f">${t('u_pw')}</label><input id="uP" type="password" autocomplete="new-password"><label class="f">${t('u_lim')}</label><input id="uL" type="number" min="0" value="100"><label class="f">${t('u_rpm')}</label><input id="uR" type="number" min="0" value="30">`,B('',['douadd',t('save')]))}
if(act==='douadd')await busy(a,'…',async()=>done(await api('/api/admin/users.create',{username:$('#uN').value,password:$('#uP').value,daily_limit:+$('#uL').value,rpm_limit:+$('#uR').value})));
if(act==='ulimit'){const u=S.usage.find(x=>x.id===id);modal(t('u_limit')+' · '+esc(u.username),`<label class="f">${t('u_lim')}</label><input id="uL" type="number" min="0" value="${u.daily_limit}"><label class="f">${t('u_rpm')}</label><input id="uR" type="number" min="0" value="${u.rpm_limit??30}">`,B('',['doulimit',t('save'),`data-id="${id}"`]))}
if(act==='doulimit')await busy(a,'…',async()=>done(await api('/api/admin/users.update',{id,daily_limit:+$('#uL').value,rpm_limit:+$('#uR').value})));
if(act==='upw'){modal(t('u_pwreset'),`<input id="uP" type="password" autocomplete="new-password">`,B('',['doupw',t('save'),`data-id="${id}"`]))}
if(act==='doupw')await busy(a,'…',async()=>done(await api('/api/admin/users.update',{id,password:$('#uP').value})));
if(act==='utog'){const r=await api('/api/admin/users.update',{id,enabled:!!+a.dataset.v});if(!r.ok)toast(r.d.error,'bad');refresh()}
if(act==='udetail'){const u=S.usage.find(x=>x.id===id);const r=await api('/api/usage/detail',{id});if(r.ok)modal(esc(u.username)+' — '+t('u_detail'),detailCards(r.d,true),`<button class="btn" data-a="cancel">OK</button>`,true)}
if(act==='grid'){SHOWGRID=!SHOWGRID;draw();return}
if(act==='addtk'){modal(t('tk_add'),tkForm(),B('',['dotk',t('tk_create')]),true)}
if(act==='tkpreset'){$('#tD').value=300;$('#tR').value=15;$('#tO').value=800;$('#tG').value=5;document.querySelectorAll('.tK').forEach(x=>x.checked=x.value==='text')}
if(act==='tkrules'){const k=(isAdmin()?S.admin.tokens:S.tokens).find(x=>x.id===+id);modal(t('tk_rules')+' · '+esc(k.name),tkForm(k),B('',['dotkrules',t('save'),`data-id="${id}"`]),true)}
if(act==='dotkrules')await busy(a,'…',async()=>done(await api('/api/token/update',{id:+id,...tkData()})));
if(act==='tkpause')await done(await api('/api/token/pause',{id:+id}));
if(act==='tkresume')await done(await api('/api/token/resume',{id:+id}));
if(act==='tkrotate'){modal(t('tk_rotate'),`<p>${t('tk_rotate_t')}</p>`,B('danger',['dotkrotate',t('tk_rotate'),`data-id="${id}"`]))}
if(act==='dotkrotate')await busy(a,'…',async()=>{const r=await api('/api/token/rotate',{id:+id});if(!r.ok){setErr(r.d.error);return}
modal(t('tk_done'),`<div class="banner" style="margin:6px 0">${I('alert')} ${t('tk_warn')}</div><div class="copyrow"><pre>${esc(r.d.token)}</pre><button class="btn sec sm" data-a="copyval" data-v="${esc(r.d.token)}">${t('copy')}</button></div>`,`<button class="btn" data-a="cancel">OK</button>`,true);refresh()});
if(act==='dotk')await busy(a,'…',async()=>{setErr('');const r=await api('/api/token/create',tkData());if(!r.ok){setErr(r.d.error);return}
modal(t('tk_done'),`<div class="banner" style="margin:6px 0">${I('alert')} ${t('tk_warn')}</div><div class="copyrow"><pre>${esc(r.d.token)}</pre><button class="btn sec sm" data-a="copyval" data-v="${esc(r.d.token)}">${t('copy')}</button></div><label class="f" style="margin-top:14px">${t('cn_h')}</label><pre>${esc(snippet(SNIP,r.d.token))}</pre>`,`<button class="btn" data-a="cancel">OK</button>`,true);refresh()});
if(act==='addm'||act==='editm'){const m=act==='editm'?S.admin.models.find(x=>x.name===a.dataset.n):null;modal(m?t('edit'):t('md_add'),modelForm(m),B('',['dosavem',t('save')]))}
if(act==='dosavem')await busy(a,'…',async()=>done(await api('/api/admin/models.save',{name:$('#mN').value,kind:$('#mK').value,rpd:+$('#mD').value||0,rpm:+$('#mM').value||0,enabled:$('#mE').checked})));
if(act==='delm'){const n=a.dataset.n;modal(t('m_del'),`<p class="mono">${esc(n)}</p>`,B('danger',['dodelm',t('del'),`data-n="${esc(n)}"`]))}
if(act==='dodelm')await done(await api('/api/admin/models.delete',{name:a.dataset.n}),t('deleted'));
});
dlg.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox'){const p=dlg.querySelector('.btn:not(.sec)');if(p)p.click()}});
boot();
// key search: filter as you type, keep the cursor where it is
document.addEventListener('input',e=>{if(e.target.id==='kq'){KQ=e.target.value;draw()}});
// numbers roll up once when a page opens; skipped for people who prefer less motion
function countUp(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;document.querySelectorAll('.stat .n,.mt2 .big').forEach(el=>{const txt=el.textContent,to=+txt.replace(/[^0-9]/g,'');if(!to||to>1e7)return;const t0=performance.now(),d=650;
const step=n=>{const k=Math.min(1,(n-t0)/d),e=1-Math.pow(1-k,3);el.textContent=k<1?Math.round(to*e).toLocaleString():txt;if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)})}
