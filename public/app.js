'use strict';
const $=s=>document.querySelector(s);
const TX={
ks_pick:['কোনো সেকশনে ক্লিক করলে তার key দেখাবে','Click a section to see its keys'],
ks_other:['অন্য সেকশন (DeepSeek, Qwen, Kimi ইত্যাদি) — এখানে তাদের key দিন','Other sections (DeepSeek, Qwen, Kimi and more) — add their keys here'],ks_gem:['Google Gemini সেকশন — আপনার Gemini key','Google Gemini section — your Gemini keys'],
cap_twin:['টা key অন্য key-এর সাথে একই Google project শেয়ার করছে — দুবার গোনা হয়নি','key(s) share a Google project with another key — not counted twice'],
pj_sort:['সাজান','Sort'],pj_sort_name:['নাম অনুযায়ী','By name'],pj_sort_today:['আজ সবচেয়ে বেশি ব্যবহার','Most used today'],pj_sort_month:['৩০ দিনে সবচেয়ে বেশি ব্যবহার','Most used (30 days)'],
pj_csv:['CSV ডাউনলোড','Download CSV'],
pj_limday:['সীমা','limit'],pj_perday:['দিন','day'],
inhm_fmt:['{h}ঘ {m}মি পরে','in {h}h {m}m'],inhm_now:['এখনই','now'],
fr_mine:['আপনার সেকশন','Your sections'],fr_tab:['ফ্রিতে কী পাওয়া যায় + হিসাব','What\'s free + planner'],fr_btn:['ফ্রিতে কী পাওয়া যায়','What\'s free'],
fr_needs:['যা লাগবে','What you need'],fr_gives:['একটা ফ্রি key দিয়ে যা পাওয়া যায়','What one free key gives'],fr_scale:['key বাড়ালে কতটা বাড়ে','How more keys add up'],
fr_model:['Model','Model'],fr_day:['দিনে','A day'],fr_min:['মিনিটে','A minute'],fr_src:['সংখ্যাটা কোথা থেকে এসেছে','Where the number comes from'],
fr_pub:['Google-এর প্রকাশিত ফ্রি লিমিট','Google\'s published free limit'],fr_rep:['আপনার key-র জন্য Google নিজে জানিয়েছে','Reported by Google for your keys'],fr_set:['প্রোভাইডারের প্রকাশিত লিমিট','Provider\'s published limit'],
fr_nofree:['ফ্রি লিমিট জানা নেই (হয়তো ফ্রি নয়)','No free limit known (may not be free)'],fr_allm:['সব model মিলিয়ে','all models together'],fr_have:['আপনার আছে','You have'],
fr_now:['আজ আপনার key দিয়ে','Today with your keys'],fr_get:['ফ্রি key নিন','Get a free key'],
pl_h:['কতগুলো key লাগবে? — হিসাব করুন','How many keys do you need? — planner'],pl_help:['দিনে কতগুলো request লাগবে লিখুন। প্রতিটি সেকশন আর model-এর ফ্রি লিমিট ধরে hub দেখাবে কতগুলো key (Google-এর জন্য কতগুলো project) লাগবে।','Type how many requests a day you need. From each section\'s and model\'s free limit, the hub shows how many keys (for Google: how many projects) you need.'],
pl_day:['দিনে কতগুলো request','Requests a day'],pl_min:['সবচেয়ে ব্যস্ত মিনিটে (ঐচ্ছিক)','In the busiest minute (optional)'],pl_kind:['কী ধরনের কাজ','Kind of work'],
pl_sec:['সেকশন','Section'],pl_need:['লাগবে','Keys needed'],pl_add:['আরও লাগবে','Still to add'],pl_ok:['যথেষ্ট আছে','Enough'],pl_fixed:['key লাগে না','no key needed'],
pl_proj:['Google project','Google projects'],pl_google:['শুধু Google দিয়ে','With Google alone'],pl_gall:['সব ফ্রি Gemini model মিলিয়ে (auto)','all its free models together (auto)'],pl_one:['১টা project দেয়','One project gives'],pl_only:['শুধু এক model চাইলে —','If you only use'],pl_on:['এই model-এ','on'],
pl_all:['এখন সব সেকশন মিলিয়ে দিনে','All your sections together now give a day'],pl_cov:['আপনার লক্ষ্য পূরণ হচ্ছে','your target is covered'],pl_short:['আরও লাগবে','short by'],
pl_note:['Google ফ্রি লিমিট project ধরে গোনে — একই project-এর key একটাই লিমিট ভাগ করে। তাই এখানে ১টা key = ১টা আলাদা project। Groq, OpenRouter, NVIDIA লিমিট account ধরে গোনে: একই account-এ বাড়তি key বানালে লিমিট বাড়ে না।','Google counts free limits per project — keys from one project share one allowance, so here 1 key = 1 separate project. Groq, OpenRouter and NVIDIA count per account: extra keys on the same account add nothing.'],
pl_nodaily:['দৈনিক সীমা নেই','no daily cap'],pl_unknown:['জানা নেই','unknown'],
t_proj:['প্রজেক্ট','Projects'],t_proj_s:['প্রতিটি key কার জন্য — আর প্রতিটি প্রজেক্ট কতটা ব্যবহার করছে','Who each key is for — and how much every project uses'],
cap_h:['আজকের মোট লিমিট','Combined limit today'],cap_help:['সব সেকশনের সব key মিলিয়ে আজ কতগুলো request করা যায়। প্রতিটি প্রোভাইডারের প্রকাশিত ফ্রি লিমিট ধরে হিসাব; Google নিজে কোনো লিমিট জানালে সেটাই ধরা হয়।','How many requests all keys in all sections allow today together. Counted from each provider\'s published free limits; when Google itself reports a limit, that number is used.'],
cap_left:['আজ বাকি','left today'],cap_of:['এর মধ্যে','of'],cap_req:['request (লেখা/চ্যাট)','requests (text & chat)'],cap_usedtoday:['আজ ব্যবহার হয়েছে','used today'],
cap_rpm:['দৈনিক সীমা নেই এমন সেকশন থেকে আরও','plus, from sections with no daily cap,'],cap_rpm2:['request প্রতি মিনিটে','requests a minute'],
cap_tok:['টোকেন সীমা','Token cap'],cap_unk:['model-এর লিমিট প্রকাশিত নয়, তাই গোনা হয়নি','models have no published limit and are not counted'],
cap_sec:['সেকশন','Section'],cap_daily:['দৈনিক লিমিট','Daily limit'],cap_used:['আজ ব্যবহার','Used today'],cap_leftc:['বাকি','Left'],cap_min:['প্রতি মিনিটে','Per minute'],cap_reset:['রিসেট','Resets'],
cap_nocap:['দৈনিক সীমা নেই','no daily cap'],cap_voice:['ভয়েস','Voice'],cap_embed:['Embedding','Embeddings'],cap_text:['লেখা ও চ্যাট','Text & chat'],
lim_model:['প্রতি key, প্রতি model','per key, per model'],lim_key:['প্রতি key (সব model মিলিয়ে)','per key (all models together)'],lim_day:['দিনে','a day'],lim_min:['মিনিটে','a minute'],lim_tok:['টোকেন দিনে','tokens a day'],
lim_none:['লিমিট প্রকাশিত নয়','no published limit'],lim_gem:['প্রতি key, প্রতি model — Google-এর ফ্রি লিমিট (Models পেজে বদলানো যায়)','per key, per model — Google\'s free limits (change them on the Models page)'],
lim_edit:['লিমিট','Limits'],lim_h:['এই সেকশনের ফ্রি লিমিট','Free limits of this section'],lim_per:['লিমিট কীভাবে গোনা হয়','How the limit counts'],lim_rpd:['দিনে কতগুলো request (খালি = সীমা নেই)','Requests a day (empty = no cap)'],
lim_rpm:['মিনিটে কতগুলো request','Requests a minute'],lim_tpd:['দিনে কত টোকেন','Tokens a day'],lim_custom:['আপনার দেওয়া','set by you'],lim_today:['আজ','today'],
pj_h:['প্রজেক্ট','Projects'],pj_help:['প্রতিটি API key একটা প্রজেক্টের — অর্থাৎ কার জন্য বা কোন কাজের জন্য। প্রজেক্টের key দিয়ে যত request হয়, সব এখানে গোনা হয়।','Every API key belongs to a project: who or what it is for. Every request made with the project\'s keys is counted here.'],
pj_new:['নতুন প্রজেক্ট','New project'],pj_name:['প্রজেক্টের নাম','Project name'],pj_person:['কার জন্য (মানুষ বা প্রতিষ্ঠান)','For whom (person or company)'],pj_note:['নোট','Note'],
pj_for:['জন্য','for'],pj_keys:['key','keys'],pj_today:['আজ','Today'],pj_week:['৭ দিন','7 days'],pj_month:['৩০ দিন','30 days'],pj_failed:['ব্যর্থ চেষ্টা','failed tries'],
pj_oflimit:['আজকের মোট লিমিটের','of today\'s combined limit'],pj_detail:['বিস্তারিত','Details'],pj_newkey:['নতুন key','New key'],pj_none:['এখনো কোনো প্রজেক্ট নেই','No projects yet'],
pj_none_t:['কাউকে key দেওয়ার আগে তার জন্য একটা প্রজেক্ট বানান — তাহলে কে কতটা ব্যবহার করছে দেখা যাবে।','Make a project before you give someone a key, so you can see how much each one uses.'],
pj_unassigned:['কোনো প্রজেক্টে নেই','Not in a project'],pj_unassigned_t:['ওয়েব চ্যাট আর প্রজেক্ট ছাড়া পুরোনো key','Web chat and old keys without a project'],
pj_del_t:['এই প্রজেক্ট আর এর সব API key মুছে যাবে — key-গুলো সাথে সাথে কাজ করা বন্ধ করবে। ব্যবহারের হিসাব থেকে যাবে।','This project is deleted together with all its API keys — they stop working at once. Usage history stays.'],
pj_req:['request','requests'],pj_tok:['টোকেন','tokens'],pj_in:['ইনপুট','input'],pj_out:['আউটপুট','output'],pj_avg:['গড় সময়','average time'],pj_cost:['খরচ','Cost'],pj_free:['$0 — শুধু ফ্রি সেকশন','$0 — free sections only'],
pj_bysec:['সেকশন অনুযায়ী','By section'],pj_bymodel:['Model অনুযায়ী','By model'],pj_bykey:['API key অনুযায়ী','By API key'],pj_byday:['দিন অনুযায়ী','By day'],pj_fails:['ব্যর্থ চেষ্টা (hub নিজে অন্য key/model-এ আবার চেষ্টা করেছে)','Failed tries (the hub retried them on another key or model)'],
pj_owner:['মালিক','owner'],pj_last:['শেষ ব্যবহার','last used'],
tk_proj:['এই key কার জন্য? (প্রজেক্ট)','Who is this key for? (project)'],tk_pick:['— বেছে নিন —','— pick one —'],tk_newproj:['+ নতুন প্রজেক্ট…','+ New project…'],
tk_need_proj:['key-টা কার জন্য, সেই প্রজেক্ট বেছে নিন','Pick who this key is for (project)'],tk_secs:['এই key কোন কোন সেকশন ব্যবহার করতে পারবে','Sections this key may use'],
tk_allsec:['সব সেকশন (পরে যেগুলো যোগ হবে সেগুলোও)','All sections (also ones added later)'],tk_onlysec:['শুধু','only'],tk_need_sec:['অন্তত একটা সেকশন বেছে নিন','Pick at least one section'],tk_onlyg:['শুধু Google (Gemini)','Only Google (Gemini)'],
sec_mon:['মনিটর','Monitor'],sec_man:['ম্যানেজ','Manage'],sec_use:['ব্যবহার','Use'],sec_logs:['লগ','Logs'],
t_prov:['সেকশন','Sections'],
t_over_s:['প্রতিটি key ও model এখন কী অবস্থায় আছে','What every key and model is doing right now'],
t_keys_s:['Gemini API key যোগ, বদল আর বন্ধ করুন','Add, replace and switch off Gemini API keys'],
t_prov_s:['প্রতিটি ফ্রি AI প্রোভাইডারের জন্য একটা সেকশন — তার key এখানে রাখুন','One section per free AI provider — keep its keys here'],
t_models_s:['কোন model চালু, তাদের মান আর দৈনিক limit','Which models are on, how good they are, and their daily limits'],
t_users_s:['কে কতটা ব্যবহার করছে, আর তাদের limit','Who uses how much, and their limits'],
t_chat_s:['যেকোনো model-এর সাথে কথা বলুন — ছবি, ভিডিও আর YouTube সহ','Talk to any model — with pictures, video and YouTube links'],
t_connect_s:['Hub API key বানান আর অ্যাপে লাগান','Make hub API keys and plug them into apps'],
t_logs_s:['প্রতিটি request এক লাইনে','Every request, one line each'],
t_log_s:['Key, ইউজার আর limit-এর ঘটনা','Key, user and limit events'],
t_wallet_s:['আজ আপনার কতটা বাকি আছে','What you have left today'],
t_give_s:['নিজের key যোগ করুন — চাইলে অন্যদের সাথে শেয়ার করুন','Add your own keys — share them if you like'],
pv_h:['সেকশন — প্রতিটি ফ্রি AI প্রোভাইডার','Sections — one per free AI provider'],
pv_help:['শুধু সেই model রাখা হয়েছে যাদের মান hub-এর Gemini model-এর সমান বা বেশি (Artificial Analysis স্কোর)। প্রোভাইডারের key দিলেই তার model চালু হয়।','Only models scoring at least as high as the Gemini models the hub runs are listed (Artificial Analysis score). Add a provider key and its models switch on.'],
pv_banner:['আগে Gemini। Gemini-র সব key শেষ হলে hub নিজে থেকেই এই প্রোভাইডারগুলোতে যায়। ভিডিও, অডিও আর PDF সবসময় Gemini-তে যায়; ছবি যায় শুধু ছবি-দেখা model-এ।','Gemini goes first. When every Gemini key is used up, the hub moves on to these providers by itself. Video, audio and PDF always go to Gemini; pictures only go to models that can see them.'],
pv_ready:['চালু','Ready'],pv_needkey:['Key দরকার','Needs a key'],pv_keyless:['Key লাগে না','No key needed'],pv_off:['বন্ধ','Off'],
pv_signup:['Key নিন','Get a key'],pv_addkey:['Key যোগ','Add key'],pv_custom:['নিজের প্রোভাইডার','Own provider'],pv_own:['নিজের','Own'],
pv_models:['model','models'],pv_model1:['model','model'],pv_test:['পরীক্ষা','Test'],pv_manage:['ম্যানেজ','Manage'],pv_first:['প্রথমে','First'],
pv_gem:['আপনার Gemini key। ভিডিও, অডিও, PDF আর YouTube শুধু এখানে চলে।','Your Gemini keys. Video, audio, PDF and YouTube run only here.'],pv_gemkeys:['Gemini key','Gemini keys'],
pv_s_ready:['প্রোভাইডার চালু','providers ready'],pv_s_models:['বাড়তি model ব্যবহারযোগ্য','extra models usable'],pv_s_free:['key ছাড়াই চলে','work without a key'],pv_s_need:['key-র অপেক্ষায়','waiting for a key'],
pv_key_h:['প্রোভাইডারের সাইটে ফ্রি অ্যাকাউন্ট খুলে API key কপি করে এখানে দিন। Hub একটা ছোট পরীক্ষা চালিয়ে দেখবে key কাজ করে কিনা।','Open a free account on the provider site, copy the API key and paste it here. The hub makes one tiny test call to check it works.'],
pv_custom_h:['যেকোনো OpenAI-compatible সার্ভিস যোগ করুন। শুধু https ঠিকানা। সেভ করার পর কার্ডে key দিন।','Add any OpenAI-compatible service. https addresses only. After saving, add its key on the card.'],
pv_name:['নাম','Name'],pv_base:['Base URL (OpenAI-compatible)','Base URL (OpenAI-compatible)'],pv_mlist:['Model (প্রতি লাইনে একটা)','Models (one per line)'],
pv_mlist_h:['লিখুন: model-id | নাম | image  (image = ছবি দেখে)','Write: model-id | label | image  (image = it can see pictures)'],pv_keyless_chk:['Key ছাড়াই চলে','Works without a key'],pv_note:['নোট','Note'],
pv_del_t:['এই প্রোভাইডার, তার model আর key মুছে যাবে।','This provider, its models and its keys will be removed.'],pv_tested:['পরীক্ষা হলো','Tested'],
ov_prov:['অন্য প্রোভাইডার','Other providers'],
md_gem:['Gemini model ও limit','Gemini models & limits'],md_other:['অন্য প্রোভাইডারের model','Models from other providers'],
md_other_h:['মান = Artificial Analysis Intelligence Index, বেশি = ভালো। বন্ধ করলে hub ওই model আর ব্যবহার করবে না।','Score = Artificial Analysis Intelligence Index; higher is better. Switch one off and the hub stops using it.'],
md_prov:['প্রোভাইডার','Provider'],md_score:['মান','Score'],md_sees:['ইনপুট','Input'],md_img:['লেখা + ছবি','Text + pictures'],
ch_pick:['Hub বেছে নেবে','Hub picks'],ch_best:['best — সবচেয়ে ভালো আগে','best — strongest first'],ch_auto_h:['আগে Gemini, তারপর অন্যগুলো','Gemini first, then the others'],
ch_best_h:['সবচেয়ে বেশি মানের model আগে','Highest-scoring model first'],ch_img:['ছবি দেখে','sees pictures'],ch_vid:['ভিডিও দেখে','watches video'],ch_busy:['ব্যস্ত','busy'],
ch_attach:['ফাইল যোগ (ছবি, ভিডিও, অডিও, PDF)','Attach a file (picture, video, audio, PDF)'],ch_yt:['YouTube লিংক','YouTube link'],ch_yt_bad:['এটা YouTube লিংক না','That is not a YouTube link'],ch_add:['যোগ করুন','Add'],
ch_prep:['প্রস্তুত হচ্ছে…','preparing…'],ch_fail:['ব্যর্থ','failed'],ch_kind:['এই ধরনের ফাইল পড়া যায় না','This kind of file cannot be read'],ch_big:['ফাইল ২ GB-র বেশি','The file is over 2 GB'],
ch_wait:['আপলোড শেষ হওয়া পর্যন্ত অপেক্ষা করুন','Wait for the upload to finish'],
ch_note:['ফাইল টেনে আনুন বা পেস্ট করুন। ভিডিও আর অডিও Google-এ ২ দিন থাকে, তারপর মুছে যায়।','Drop or paste files here. Videos and audio stay at Google for 2 days, then they are deleted.'],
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
u_today:['আজ','today'],u_left:['বাকি','left'],m_lim:['লিমিট','limit'],u_limunk:['limit অজানা','limit unknown'],u_perday:['/দিন','/day'],u_reset:['গণনা আবার ০ হবে','Counts reset at'],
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
const ICO={folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',gauge:'<path d="m12 14 4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>',layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
video:'<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3z"/>',clip:'<path d="M21 11.5 12.5 20a5 5 0 0 1-7-7L14 4.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.7-7.7"/>',
send:'<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',dash:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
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
function inHM(x){const s=Math.round(ts(x)-Date.now()/1000);if(!(s>0))return t('inhm_now');const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return t('inhm_fmt').replace('{h}',h).replace('{m}',m)}
function clock(x){return new Date(ts(x)*1000).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}
function ago(x){return x?dur(Date.now()/1000-x)+' '+t('ago'):t('never')}
async function api(p,b){try{const r=await fetch(p,{method:b?'POST':'GET',headers:{'Content-Type':'application/json'},body:b?JSON.stringify(b):undefined});let d={};try{d=await r.json()}catch(e){}DOWN=false;return{ok:r.ok,s:r.status,d}}catch(e){DOWN=true;return{ok:false,s:0,d:{error:t('err_net')}}}}
function toast(m,k){const e=document.createElement('div');e.className='toast '+(k||'');e.textContent=m;$('#toasts').appendChild(e);setTimeout(()=>e.remove(),3800)}
async function copy(txt){try{await navigator.clipboard.writeText(txt)}catch(e){const a=document.createElement('textarea');a.value=txt;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove()}toast(t('copied'),'good')}
const dlg=$('#dlg');
function modal(title,body,buttons,wide){dlg.className=wide?'wide':'';dlg.innerHTML=`<div class="dh">${title}</div><div class="db">${body}</div><div class="df">${buttons||''}</div>`;if(!dlg.open)dlg.showModal();const f=dlg.querySelector('input:not([type=checkbox]),select');if(f)f.focus()}
function closeModal(){if(dlg.open)dlg.close()}
setTimeout(()=>dlg.addEventListener('close',()=>{if(LATER)refresh()}),0);
dlg.addEventListener('click',e=>{if(e.target===dlg)closeModal()});
function setErr(m){let e=dlg.querySelector('.err');if(!e){e=document.createElement('div');e.className='err';dlg.querySelector('.db').appendChild(e)}e.textContent=m||''}
const isAdmin=()=>ME&&ME.role==='admin';
/* ---------- login ---------- */
function loginView(msg){$('#app').innerHTML=`<div class="auth"><div class="login card"><div class="logo">${I('key')}</div><h1>Gemini Key Hub</h1><div class="tag">${t('tag')}</div>
<label class="f">${t('user')}</label><input id="lu" autocomplete="username"><label class="f">${t('pass')}</label><input id="lp" type="password" autocomplete="current-password">
<div class="err" id="lerr">${esc(msg||'')}</div><button class="btn pri" style="width:100%;justify-content:center;margin-top:16px;padding:11px" id="dologin">${t('signin')}</button>
<div class="hint" style="text-align:center;margin-top:12px">${t('noacc')}</div><div class="secure"><span>${I('lock')}${t('sec1')}</span><span>${I('shield')}${t('sec2')}</span><span>${I('users')}${t('sec3')}</span></div><div style="text-align:center;margin-top:12px"><button class="btn sec sm" id="lang">বাংলা / EN</button></div></div></div>`;
$('#lu').focus();const go=async()=>{const b=$('#dologin');b.disabled=true;const r=await api('/api/login',{username:$('#lu').value,password:$('#lp').value});b.disabled=false;if(r.ok)await boot();else $('#lerr').textContent=r.d.error||''};
$('#dologin').onclick=go;$('#lp').addEventListener('keydown',e=>{if(e.key==='Enter')go()})}
/* ---------- shell ---------- */
function tabs(){return isAdmin()?[['over','t_over','dash','mon'],['keys','t_keys','key','man'],['prov','t_prov','layers','man'],['models','t_models','cpu','man'],['users','t_users','users','man'],['proj','t_proj','folder','use'],['connect','t_connect','plug','use'],['chat','t_chat','chat','use'],['reqlog','t_logs','list','logs'],['log','t_log','activity','logs']]
:[['over','t_wallet','wallet','use'],['proj','t_proj','folder','use'],['connect','t_connect','plug','use'],['chat','t_chat','chat','use'],['give','t_give','plusc','use']]}
function navCount(id){if(!S)return '';if(id==='proj')return (S.projects||[]).length;if(!S.admin)return '';const A=S.admin;if(id==='keys')return A.profiles.length;if(id==='prov'){const o=A.providers.filter(p=>p.id!=='gemini');return o.filter(p=>p.enabled&&p.ready).length+'/'+o.length}if(id==='users')return S.usage.length;return ''}
function shell(){const T=tabs();if(!T.some(x=>x[0]===TAB))TAB=T[0][0];const cur=T.find(x=>x[0]===TAB);let sec='';
const nav=T.map(x=>{const h=isAdmin()&&x[3]!==sec?`<div class="sect">${t('sec_'+x[3])}</div>`:'';sec=x[3];const c=navCount(x[0]);
return h+`<button data-tab="${x[0]}" class="${TAB===x[0]?'on':''}" ${TAB===x[0]?'aria-current="page"':''}><span class="i">${I(x[2])}</span>${t(x[1])}${c!==''?`<span class="cnt">${c}</span>`:''}</button>`}).join('');
$('#app').innerHTML=`<div class="layout"><aside class="side"><div class="brand"><div class="logo">${I('key')}</div><div><b>Gemini Key Hub</b><span class="live"><span class="dot ${DOWN?'off':''}"></span><span id="livetx">${DOWN?t('down'):t('live')}</span></span></div></div>
<nav class="snav">${nav}</nav>
<div class="sfoot"><span class="who-me"><i>${esc(ME.username[0].toUpperCase())}</i>${esc(ME.username)}${isAdmin()?' · admin':''}</span><div class="row"><button class="btn sec sm" id="lang" title="Language">${I('globe')} বাংলা / EN</button><button class="btn sec sm icon" data-a="pw" title="${t('pw_h')}" aria-label="${t('pw_h')}">${I('lock')}</button><button class="btn sec sm icon" data-a="logout" title="${t('logout')}" aria-label="${t('logout')}">${I('logout')}</button></div></div></aside>
<div class="content"><div class="ptitle"><div><h2>${t(cur[1])}</h2><div class="sub">${t(cur[1]+'_s')}</div></div></div><main id="main"></main></div></div>`;draw(true)}
function draw(force){if(!S||!ME||!$('#main'))return;const d=document.querySelector('.dot');if(d){d.classList.toggle('off',DOWN);$('#livetx').textContent=DOWN?t('down'):t('live')}
if(TAB==='chat'&&!force)return; // never wipe the chat while someone is typing
const f={proj:projTab,prov:provTab,reqlog:reqLogTab,over:isAdmin()?overAdmin:walletTab,keys:keysTab,users:usersTab,chat:chatTab,connect:connectTab,models:modelsTab,log:logTab,give:giveTab}[TAB];const fe=document.activeElement,fid=fe&&fe.id&&$('#main').contains(fe)?fe.id:null,sel=fid&&fe.selectionStart!=null?[fe.selectionStart,fe.selectionEnd]:null;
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
function overAdmin(){const A=S.admin,mods=A.models.filter(m=>m.enabled&&(m.provider||'gemini')==='gemini'),ids=A.profiles.map(p=>p.id);
let ready=0,inuse=0;for(const id of ids){const cs=mods.map(m=>(A.status[m.name]||[]).find(r=>r.key_id===id)).filter(Boolean);if(cs.some(c=>c.state==='in_use'))inuse++;else if(cs.some(c=>c.state==='available'))ready++}
const today=S.usage.reduce((a,u)=>a+u.today_requests+u.today_own,0);
const st=`<div class="grid stats"><div class="card stat ac"><div class="ic">${I('key')}</div><div><div class="n">${ids.length}</div><div class="l">${t('s_keys')}</div></div></div><div class="card stat ok"><div class="ic">${I('check')}</div><div><div class="n">${ready}</div><div class="l">${t('s_ready')}</div></div></div><div class="card stat inu"><div class="ic">${I('bolt')}</div><div><div class="n">${inuse}</div><div class="l">${t('s_use')}</div></div></div><div class="card stat wait"><div class="ic">${I('trend')}</div><div><div class="n">${num(today)}</div><div class="l">${t('s_req')}</div></div></div></div>`;
const ks=keyStatusCard(A,mods);
if(!ids.length)return st+capCard()+`<div class="card empty"><div class="big">${I('key')}</div><h3>${t('e_title')}</h3><p>${t('e_text')}</p><button class="btn" data-a="add">${t('add')}</button></div>`;
const head=`<tr><th>Key</th>${mods.map(m=>`<th>${esc(m.name)}<div class="small mu" style="font-weight:400">${m.kind==='tts'?'voice':m.kind==='embed'?'embed':'text'} · ${m.rpd?t('m_lim')+' '+num(m.rpd)+t('u_perday'):t('u_limunk')}</div></th>`).join('')}</tr>`;
const rows=A.profiles.map(k=>`<tr><td class="key"><b>${esc(k.label||'—')} ${k.owner?`<span class="pill ${k.shared?'ac':'off'}">${esc(k.owner)} · ${k.shared?t('shared'):t('private')}</span>`:''}</b><span class="who">${k.gmail?esc(k.gmail)+' · ':''}…${esc(k.tail)}</span><div class="kstat">${t('u_today')} <strong>${num(k.today||0)}</strong>${keyLeft(k.id,mods,A)}</div></td>${mods.map(m=>{const r=(A.status[m.name]||[]).find(x=>x.key_id===k.id);return `<td>${r?cell(r):''}</td>`}).join('')}</tr>`).join('');
const nx=`<tr class="next"><td><b>${t('nextup')}</b></td>${mods.map(m=>{const r=(A.status[m.name]||[]).find(x=>x.state==='available'&&x.position===1);return `<td>${r?esc((r.label||'—')+' …'+r.tail):'<span class="mu">—</span>'}</td>`}).join('')}</tr>`;
const grid=SHOWGRID?`<div class="scroll" style="margin-top:10px"><table>${head}${rows}${nx}</table></div>
<div class="legend"><span><span class="pill ok">Ready</span> ${t('lg_ready')}</span><span><span class="pill use">${t('inuse')}</span> ${t('lg_use')}</span><span><span class="pill wait">${t('usedup')}</span> ${t('lg_wait')}</span></div>`:'';
return st+capCard()+modelSummaryCard(A,mods)+ks+(SHOWGRID?`<div class="card"><div class="h"><b>${t('grid')}</b>${TIP('grid_help')}<span class="sp"></span><button class="btn ghost sm" data-a="grid">${t('g_hide')}</button></div>${grid}</div>`:`<button class="linkbtn" data-a="grid">${t('g_show')}</button>`)}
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
let KSEC='';
function keysTab(){const P=S.admin.providers||[];const all=[...P.filter(p=>p.id==='gemini'),...P.filter(p=>p.id!=='gemini')];
const count=p=>p.id==='gemini'?S.admin.profiles.length:p.keys.length;
const card=p=>`<div class="prov ${KSEC===p.id?'sel':''}" data-a="ksec" data-p="${esc(p.id)}" role="button" tabindex="0" aria-expanded="${KSEC===p.id}"><div class="ph"><div class="pav" style="background:hsl(${HUE(p.id)} 55% 45%)">${esc(p.name[0])}</div><div style="min-width:0;flex:1"><b>${esc(p.name)}</b><span class="who">${p.keyless?t('pv_keyless'):nK(count(p))}</span></div></div></div>`;
const x=all.find(p=>p.id===KSEC);
const open=!x?`<div class="card empty" style="padding:22px"><h3>${t('ks_pick')}</h3></div>`:x.id==='gemini'?gemKeys():`<div class="card"><div class="h"><b>${esc(x.name)}</b><span class="sp"></span><button class="btn ghost sm" data-tab="prov">${I('layers')}${t('t_prov')}</button>${x.keyless?'':`<button class="btn sm" data-a="pvadd" data-p="${esc(x.id)}">${I('plus')}${t('pv_addkey')}</button>`}</div>${x.keyless?`<p class="note">${t('pv_keyless')}</p>`:x.keys.length?x.keys.map(k=>`<div class="pk"><span class="sdot ${k.status==='rejected'?'bad':k.enabled?'ok':''}"></span><b>${esc(k.label||'Key')}</b><span class="mono mu">…${esc(k.tail)}</span><span class="pill ${k.status==='rejected'?'bad':k.enabled?'ok':'off'}">${k.status==='rejected'?t('rejected'):k.enabled?'OK':t('off')}</span></div>`).join(''):`<p class="note">${t('pv_needkey')}</p>`}</div>`;
return `<div class="pgrid ksg">${all.map(card).join('')}</div><div id="ksopen">${open}</div>`}
function gemKeys(){const P=S.admin.profiles;const q=KQ.trim().toLowerCase();const F=q?P.filter(p=>[p.label,p.gmail,p.tail,p.owner].join(' ').toLowerCase().includes(q)):P;const list=!P.length?null:!F.length?`<div class="empty" style="padding:20px"><h3>${t('kq_none')}</h3></div>`:F.map(p=>{const st=p.status==='rejected'?`<span class="pill bad">${t('rejected')}</span>`:!p.enabled?`<span class="pill off">${t('off')}</span>`:'<span class="pill ok">OK</span>';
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
${tkProjFields(k)}<div class="hint" style="margin:14px 0 4px"><b>${t('tk_rules_h')}</b> <button class="btn ghost sm" type="button" data-a="tkpreset">${t('tk_preset')}</button></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 12px">
<div><label class="f">${t('tk_dl')}</label><input id="tD" type="number" min="0" value="${v(k.daily_limit)}" placeholder="0"></div>
<div><label class="f">${t('tk_rpm')}</label><input id="tR" type="number" min="0" value="${v(k.rpm_limit)}" placeholder="0"></div>
<div><label class="f">${t('tk_mo')}</label><input id="tO" type="number" min="0" value="${v(k.max_output)}" placeholder="0"></div>
<div><label class="f">${t('tk_exp')}</label><input id="tE" type="number" min="0" value="${days}" placeholder="0"></div></div>
<label class="f" style="margin-top:8px">${t('tk_kinds')}</label><div style="display:flex;gap:14px;flex-wrap:wrap">${['text','tts','embed'].map(x=>`<label class="chk"><input type="checkbox" class="tK" value="${x}" ${kd.includes(x)?'checked':''}> ${t('tk_k_'+x)}</label>`).join('')}</div>
<label class="f" style="margin-top:8px">${t('tk_ips')} ${TIP('tk_noip_hint')}</label><input id="tI" autocomplete="off" placeholder="203.0.113.7" value="${esc(k.allowed_ips||'')}">
<label class="f" style="margin-top:8px">${t('tk_guard')}</label><input id="tG" type="number" min="0" value="${v(k.guard_ips)}" placeholder="0">`}
function tkData(){const own=$('#tP')&&$('#tP').dataset.owner;return{...tkProjData(),...(own&&+own!==ME.id?{user_id:+own}:{}),name:$('#tN').value,daily_limit:$('#tD').value,rpm_limit:$('#tR').value,max_output:$('#tO').value,...($('#tE').value!==$('#tE').defaultValue?{expires_days:$('#tE').value||0}:{}),kinds:[...document.querySelectorAll('.tK:checked')].map(x=>x.value),allowed_ips:$('#tI').value,guard_ips:$('#tG').value}}
function connectTab(){const T=[...(isAdmin()?S.admin.tokens:S.tokens)].sort((a,b)=>projName(a.project_id).localeCompare(projName(b.project_id))||a.id-b.id);const list=T.length?T.map((k,i)=>`${!i||projName(T[i-1].project_id)!==projName(k.project_id)?`<div class="dh2">${I('folder')} ${esc(projName(k.project_id))}</div>`:''}<div class="kc"><div class="av">${I('bot')}</div><div class="info"><b>${esc(k.name)} ${k.username&&isAdmin()?`<span class="pill ac">${esc(k.username)}</span>`:''}${tkPills(k)}</b>${tkProj(k)}<span class="who"><span class="mono">hub_…${esc(k.tail)}</span> · ${t('tk_seen')}: ${k.last_used_at?ago(k.last_used_at):t('never')}${tkSummary(k)}</span>${k.paused_reason?`<span class="who" style="color:var(--bad)">${I('alert')} ${esc(k.paused_reason)}</span>`:''}</div><div class="acts"><button class="btn ghost sm" data-a="tkrules" data-id="${k.id}">${I('shield')}${t('tk_rules')}</button> ${k.enabled?`<button class="btn ghost sm" data-a="tkpause" data-id="${k.id}">${t('tk_pause')}</button>`:`<button class="btn ghost sm" data-a="tkresume" data-id="${k.id}">${t('tk_resume')}</button>`} <button class="btn ghost sm" data-a="tkrotate" data-id="${k.id}">${I('refresh')}${t('tk_rotate')}</button> <button class="btn ghost sm d" data-a="deltk" data-id="${k.id}">${t('del')}</button></div></div>`).join(''):`<div class="empty" style="padding:20px"><div class="big">${I('bot')}</div><h3>${t('tk_none')}</h3></div>`;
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
/* ---------- what each free plan gives, and how many keys a target needs ---------- */
let PVV='mine';const PL={d:1000,m:'',kind:'text'};
const nK=n=>num(n)+' '+(n===1&&LANG!=='bn'?'key':t('pj_keys'));
const kindName=k=>t(k==='tts'?'cap_voice':k==='embed'?'cap_embed':'cap_text');
function planRows(){const C=S.capacity,D=Math.min(1e9,Math.max(1,+PL.d||1)),M=+PL.m||0,K=PL.kind,rows=[];
const need=(rpd,rpm)=>{let n=rpd?Math.ceil(D/rpd):rpm?1:null;if(M&&rpm)n=Math.max(n||1,Math.ceil(M/rpm));return n};
for(const x of C.sections){if(!x.enabled&&!x.keys)continue;
 if(x.per==='key'){if(K!=='text'||!x.models.some(m=>m.kind==='text'))continue;
  if(!x.rpd&&!x.rpm)continue;rows.push({x,label:t('fr_allm'),rpd:x.rpd,rpm:x.rpm,need:x.keyless?null:need(x.rpd,x.rpm),fixed:x.keyless})}
 else for(const m of x.models.filter(m=>m.kind===K)){if(!m.rpd&&!m.rpm)continue;rows.push({x,label:m.label,rpd:m.rpd,rpm:m.rpm,need:x.keyless?null:need(m.rpd,m.rpm),fixed:x.keyless,est:m.estimated})}}
return rows.sort((a,b)=>(b.x.id==='gemini')-(a.x.id==='gemini')||(a.fixed-b.fixed)||((a.need??1e9)-(b.need??1e9)))}
function planHTML(){const C=S.capacity,D=Math.min(1e9,Math.max(1,+PL.d||1)),K=PL.kind,rows=planRows(),T=C.total[K]||{limit:0};
const GS=C.sections.find(x=>x.id==='gemini'&&x.enabled)||{models:[],keys:0},gm=GS.models.filter(m=>m.kind===K&&m.rpd),gk=GS.keys;
const gDay=gm.reduce((a,m)=>a+m.rpd,0),gMin=gm.reduce((a,m)=>a+(m.rpm||0),0),M=+PL.m||0;
let gNeed=gDay?Math.ceil(D/gDay):null;if(gNeed&&M&&gMin)gNeed=Math.max(gNeed,Math.ceil(M/gMin));
const best=rows.filter(r=>r.x.id==='gemini'&&r.need).sort((a,b)=>a.need-b.need)[0];
const head=gNeed?`<div class="plhead"><div class="mu small">${t('pl_google')} — ${t('pl_gall')}</div><div class="capbig">${num(gNeed)}<span> ${t('pl_proj')}</span></div><div class="mu small">${t('pl_one')}: <b>${num(gDay)}</b> ${t('lim_day')}${gMin?' · '+num(gMin)+' '+t('lim_min'):''} · ${t('fr_have')} ${nK(gk)}${gNeed>gk?` · ${t('pl_add')}: <b>${num(gNeed-gk)}</b>`:` · <b style="color:var(--ok)">${t('pl_ok')}</b>`}</div>${best?`<div class="mu small" style="margin-top:4px">${t('pl_only')} ${esc(best.label)}: ${num(best.need)} ${t('pl_proj')}</div>`:''}</div>`:'';
const allRpm=M?C.sections.filter(x=>x.enabled&&x.ready).reduce((a,x)=>a+secRpm(x),0):0;
const all=`<div class="plhead"><div class="mu small">${t('pl_all')}</div><div class="capbig">${T.limit?num(T.limit):'—'}<span> ${t('pj_req')}</span></div><div class="mu small">${T.limit>=D?`<b style="color:var(--ok)">${t('pl_cov')}</b>`:`${t('pl_short')} <b>${num(D-(T.limit||0))}</b>`}${T.rpm_uncapped?` · + ${num(T.rpm_uncapped)} ${t('cap_rpm2')}`:''}${M&&allRpm<M?` · ${t('pl_short')} <b>${num(M-allRpm)}</b> ${t('cap_rpm2')}`:''}</div></div>`;
const tr=rows.map(r=>{const have=r.x.keys,add=r.need!=null?Math.max(0,r.need-have):0;return `<tr class="${r.x.id==='gemini'?'gem':''}"><td><b>${esc(r.x.name)}</b></td><td>${esc(r.label)}</td><td>${r.rpd?num(r.rpd):`<span class="mu">${t('pl_nodaily')}</span>`}</td><td>${r.rpm?num(r.rpm):'—'}</td>
<td>${r.fixed?`<span class="mu">${t('pl_fixed')}</span>`:r.need!=null?`<b>${num(r.need)}</b>`:'—'}</td><td>${r.fixed?'—':num(have)}</td>
<td>${r.fixed||r.need==null?'—':add?(r.x.id==='gemini'?`<button class="btn sec sm" data-tab="keys">+${num(add)}</button>`:safeUrl(r.x.signup)?`<a class="btn sec sm" href="${esc(safeUrl(r.x.signup))}" target="_blank" rel="noopener noreferrer">+${num(add)} ${I('ext')}</a>`:`<b>+${num(add)}</b>`):`<span class="pill ok">${t('pl_ok')}</span>`}</td></tr>`}).join('');
return `<div class="plheads">${head}${all}</div><div class="scroll" style="margin-top:12px"><table><tr><th>${t('pl_sec')}</th><th>${t('fr_model')}</th><th>${t('fr_day')} (1 key)</th><th>${t('fr_min')} (1 key)</th><th>${t('pl_need')}</th><th>${t('fr_have')}</th><th>${t('pl_add')}</th></tr>${tr||`<tr><td colspan="7" class="mu">${t('fr_nofree')}</td></tr>`}</table></div><p class="note" style="margin-top:10px">${I('info')} ${t('pl_note')}</p>`}
function freeCard(x){const F=x.free||{},P=(S.admin.providers||[]).find(p=>p.id===x.id)||{};
const st=!x.enabled?`<span class="pill off">${t('off')}</span>`:x.ready?`<span class="pill ok">${t('pv_ready')}</span>`:x.keyless?`<span class="pill ok">${t('pv_keyless')}</span>`:`<span class="pill wait">${t('pv_needkey')}</span>`;
const ko={text:0,tts:1,embed:2},ms=[...x.models].sort((a,b)=>(ko[a.kind]??3)-(ko[b.kind]??3)||(b.rpd||0)-(a.rpd||0));
const tab=x.per==='key'?`<div class="plim">${I('gauge')}<div>${esc(limText(x))}</div></div><div class="pm">${ms.map(m=>`<span class="pmc">${esc(m.label)}</span>`).join('')}</div>`
:`<div class="scroll"><table><tr><th>${t('fr_model')}</th><th>${t('fr_day')}</th><th>${t('fr_min')}</th><th>${t('fr_src')}</th></tr>${ms.map(m=>`<tr><td>${esc(m.label)}${m.kind!=='text'?` <span class="pill">${kindName(m.kind)}</span>`:''}</td><td>${m.rpd?num(m.rpd):'—'}</td><td>${m.rpm?num(m.rpm):'—'}</td><td class="mu small">${!m.rpd&&!m.rpm?t('fr_nofree'):x.id==='gemini'?`<span class="pill ${m.estimated?'':'ok'}">${t(m.estimated?'fr_pub':'fr_rep')}</span>`:t(x.custom_limits?'lim_custom':'fr_set')}</td></tr>`).join('')}</table></div>`;
const K=x.kinds.text||{};
const line=(ic,l,v)=>v?`<div class="frow">${I(ic)}<div><div class="mu small">${l}</div><div>${esc(v)}</div></div></div>`:'';
return `<div class="prov${x.id==='gemini'?' wide':''}" id="fr-${esc(x.id)}"><div class="ph"><div class="pav" style="background:${x.id==='gemini'?'linear-gradient(135deg,var(--ac),var(--ac2))':`hsl(${HUE(x.id)} 55% 45%)`}">${esc((x.name||'?')[0])}</div><div style="min-width:0;flex:1"><b>${esc(x.name)}</b> ${st}<span class="who">${x.keyless?t('pv_keyless'):t('fr_have')+' '+nK(x.keys)}${x.ready?` · ${t('fr_now')}: ${K.limit?num(K.used)+' / '+num(K.limit):num(K.used_all||0)+' '+t('cap_usedtoday')}`:''}</span></div></div>
${line('check',t('fr_needs'),F.needs)}${line('bolt',t('fr_gives'),F.gives)}${tab}${line('layers',t('fr_scale'),F.scale)}${F.warn?`<div class="banner warn small" style="margin:0">${I('alert')}<div>${esc(F.warn)}</div></div>`:''}
<div class="pf">${x.signup&&safeUrl(x.signup)?`<a class="btn sec sm" href="${esc(safeUrl(x.signup))}" target="_blank" rel="noopener noreferrer">${I('ext')}${t('fr_get')}</a>`:''}${x.keyless?'':x.id==='gemini'?`<button class="btn sm" data-tab="keys">${I('plus')}${t('pv_addkey')}</button>`:`<button class="btn sm" data-a="pvadd" data-p="${esc(x.id)}">${I('plus')}${t('pv_addkey')}</button>`}</div></div>`}
function freeView(){const C=S.capacity;if(!C)return '';
return `<div class="card"><div class="h"><b>${t('pl_h')}</b>${TIP('pl_help')}</div><div class="plin"><div><label class="f" for="plD">${t('pl_day')}</label><input id="plD" type="number" min="1" value="${esc(PL.d)}"></div><div><label class="f" for="plM">${t('pl_min')}</label><input id="plM" type="number" min="0" value="${esc(PL.m)}" placeholder="—"></div><div><label class="f" for="plK">${t('pl_kind')}</label><select id="plK">${['text','tts','embed'].map(k=>`<option value="${k}" ${PL.kind===k?'selected':''}>${kindName(k)}</option>`).join('')}</select></div></div><div id="plan">${planHTML()}</div></div>
<div class="pgrid" style="margin-top:16px">${C.sections.filter(x=>x.free||x.keys).map(freeCard).join('')}</div>`}
document.addEventListener('input',e=>{const id=e.target.id;if(id==='plD'||id==='plM'||id==='plK'){PL[id==='plD'?'d':id==='plM'?'m':'kind']=e.target.value;const el=$('#plan');if(el)el.innerHTML=planHTML()}});
/* ---------- combined limit (admin) ---------- */
const secRpm=x=>x.per==='key'?(x.rpm?x.rpm*x.keys:0):x.models.filter(m=>m.kind==='text').reduce((a,m)=>a+(m.rpm_total||0),0);
function limText(x){if(!x)return '';if(x.id==='gemini')return t('lim_gem');const p=[];if(x.rpd)p.push(num(x.rpd)+' '+t('lim_day'));if(x.rpm)p.push(num(x.rpm)+' '+t('lim_min'));if(x.tpd)p.push(num(x.tpd)+' '+t('lim_tok'));
return (p.length?p.join(' · ')+' — '+t(x.per==='key'?'lim_key':'lim_model'):t('lim_none'))+(x.custom_limits?' ('+t('lim_custom')+')':'')}
function limLine(id){const x=S.capacity&&S.capacity.sections.find(c=>c.id===id);if(!x)return '';const K=x.kinds.text||{};
const today=K.limit?`<b>${num(K.used)}</b> / ${num(K.limit)} ${t('lim_today')}`:`<b>${num(K.used_all||0)}</b> ${t('cap_usedtoday')}`;
return `<div class="plim">${I('gauge')}<div><div>${esc(limText(x))}</div><div class="mu small">${x.ready?today:''}</div></div><span class="sp"></span>${x.free?`<button class="btn ghost sm" data-a="pvfree" data-p="${esc(id)}">${t('fr_btn')}</button>`:''}${id==='gemini'?'':`<button class="btn ghost sm" data-a="pvlim" data-p="${esc(id)}">${t('lim_edit')}</button>`}</div>`}
function capCard(){const C=S.capacity;if(!C)return '';const T=C.total.text||{limit:0,used:0,left:0,used_all:0,rpm_uncapped:0,unknown:0,tokens_limit:0};
const pct=T.limit?Math.min(100,T.used/T.limit*100):0;
const tile=(k,ic,l)=>{const K=C.total[k];if(!K||(!K.limit&&!K.used_all))return '';return `<div class="ctile"><div class="mu small">${I(ic)} ${l}</div><div class="cbig">${K.limit?num(K.left):'—'}<span class="mu small"> / ${K.limit?num(K.limit):t('unknown')}</span></div><div class="mu small">${num(K.used_all)} ${t('cap_usedtoday')}</div></div>`};
const rows=C.sections.filter(x=>x.enabled).sort((a,b)=>b.ready-a.ready||((b.kinds.text||{}).limit||0)-((a.kinds.text||{}).limit||0)).map(x=>{const K=x.kinds.text||{limit:0,used:0,left:0,used_all:0},rpm=secRpm(x);
return `<tr class="${x.ready?'':'dim'}"><td><b>${esc(x.name)}</b><div class="who">${x.ready?(x.keyless?t('pv_keyless'):nK(x.keys)):t('pv_needkey')}</div>${x.shared_keys?`<div class="who" style="color:var(--wait)">${I('alert')} ${num(x.shared_keys)} ${t('cap_twin')}</div>`:''}</td>
<td>${!x.ready?'—':K.limit?num(K.limit):rpm?`<span class="mu">${t('cap_nocap')}</span>`:`<span class="mu">${t('unknown')}</span>`}</td><td>${x.ready?num(K.used_all||0):'—'}</td>
<td style="min-width:120px">${x.ready&&K.limit?`<b>${num(K.left)}</b><div class="bar ${K.used/K.limit>=.85?'hot':''}" style="margin-top:5px"><i style="width:${Math.min(100,K.used/K.limit*100)}%"></i></div>`:'—'}</td>
<td>${x.ready&&rpm?num(rpm):'—'}</td><td class="mu small">${x.ready?(()=>{const r=new Date(x.resets_at).getTime()/1000;return clock(r)+' · '+inHM(r)})():''}</td></tr>`}).join('');
return `<div class="card capc"><div class="h"><b>${t('cap_h')}</b>${TIP('cap_help')}<span class="sp"></span><button class="btn sec sm" data-tab="prov">${I('layers')}${t('t_prov')}</button></div>
<div class="caphead"><div><div class="capbig">${num(T.left)}<span> ${t('cap_left')}</span></div><div class="mu">${t('cap_of')} <b>${num(T.limit)}</b> ${t('cap_req')} · ${num(T.used_all)} ${t('cap_usedtoday')}</div>
<div class="bar ${pct>=85?'hot':''}" style="margin:10px 0 8px;height:8px"><i style="width:${pct}%"></i></div>
<div class="mu small">${T.rpm_uncapped?`${t('cap_rpm')} <b>${num(T.rpm_uncapped)}</b> ${t('cap_rpm2')}`:''}${T.tokens_limit?` · ${t('cap_tok')}: ${num(T.tokens_limit)} ${t('lim_tok')}`:''}${T.unknown?` · ${T.unknown} ${t('cap_unk')}`:''}</div></div>
<div class="ctiles">${tile('tts','voice',t('cap_voice'))}${tile('embed','embed',t('cap_embed'))}</div></div>
<div class="scroll" style="margin-top:14px"><table><tr><th>${t('cap_sec')}</th><th>${t('cap_daily')}</th><th>${t('cap_used')}</th><th>${t('cap_leftc')}</th><th>${t('cap_min')}</th><th>${t('cap_reset')}</th></tr>${rows}</table></div></div>`}
/* ---------- projects ---------- */
let TKPROJ=null;
const projName=id=>((S.projects||[]).find(p=>p.id===id)||{}).name||'';
let PJSORT='name';
function projTab(){const P=S.projects||[],lim=S.capacity&&S.capacity.total.text&&S.capacity.total.text.limit,U=S.unassigned||{};
const share=n=>lim&&n?` · ${(n/lim*100).toFixed(n/lim<.01?2:1)}% ${t('pj_oflimit')}`:'';
const stat=(l,n,tk)=>`<div><span class="mu small">${l}</span><b>${num(n)}</b><span class="mu small"> ${t('pj_req')}${tk!=null?' · '+num(tk)+' '+t('pj_tok'):''}</span></div>`;
const card=p=>`<div class="pcard"><div class="ph"><div class="pav" style="background:hsl(${HUE(p.name)} 55% 45%)">${esc(p.name[0].toUpperCase())}</div><div style="min-width:0;flex:1"><b>${esc(p.name)}</b>${p.person?` <span class="pill ac">${t('pj_for')} ${esc(p.person)}</span>`:''}${isAdmin()&&p.user_id!==ME.id?` <span class="pill off">${t('pj_owner')} ${esc(p.owner)}</span>`:''}<span class="who">${nK(p.keys)} · ${t('pj_last')}: ${p.last_used?ago(p.last_used):t('never')}</span></div></div>
${p.note?`<p class="note">${esc(p.note)}</p>`:''}<div class="pstat">${stat(t('pj_today'),p.today,p.today_tokens)}${stat(t('pj_week'),p.week)}${stat(t('pj_month'),p.month,p.month_tokens)}</div>
<div class="mu small">${p.month_failed?`${num(p.month_failed)} ${t('pj_failed')} (30d)`:''}${share(p.today)}</div>
<div class="pf"><button class="btn sm" data-a="pjdetail" data-id="${p.id}">${I('trend')}${t('pj_detail')}</button><button class="btn sec sm" data-a="pjkey" data-id="${p.id}">${I('plus')}${t('pj_newkey')}</button><span class="sp"></span><button class="btn ghost sm" data-a="pjedit" data-id="${p.id}">${t('edit')}</button><button class="btn ghost sm d" data-a="pjdel" data-id="${p.id}">${t('del')}</button></div></div>`;
const un=U.month?`<div class="pcard dimc"><div class="ph"><div class="pav" style="background:var(--off)">?</div><div style="flex:1"><b>${t('pj_unassigned')}</b><span class="who">${t('pj_unassigned_t')}</span></div></div><div class="pstat">${stat(t('pj_today'),U.today)}${stat(t('pj_month'),U.month,U.month_tokens)}</div></div>`:'';
const head=`<div class="card" style="padding:14px 18px;margin-bottom:16px"><div class="h" style="margin:0"><b>${t('pj_h')} (${P.length})</b>${TIP('pj_help')}<span class="sp"></span>${P.length>1?`<select id="pjSort" aria-label="${t('pj_sort')}" title="${t('pj_sort')}" style="width:auto;margin:0 8px 0 0">${[['name','pj_sort_name'],['today','pj_sort_today'],['month','pj_sort_month']].map(([v,k])=>`<option value="${v}" ${PJSORT===v?'selected':''}>${t(k)}</option>`).join('')}</select>`:''}<button class="btn" data-a="pjnew">${I('plus')}${t('pj_new')}</button></div></div>`;
if(!P.length)return head+`<div class="card empty"><div class="big">${I('folder')}</div><h3>${t('pj_none')}</h3><p>${t('pj_none_t')}</p><button class="btn" data-a="pjnew">${t('pj_new')}</button></div>`+(un?`<div class="pgrid" style="margin-top:16px">${un}</div>`:'');
const SP=[...P].sort(PJSORT==='today'?(a,b)=>(b.today||0)-(a.today||0)||String(a.name).localeCompare(String(b.name)):PJSORT==='month'?(a,b)=>(b.month||0)-(a.month||0)||String(a.name).localeCompare(String(b.name)):(a,b)=>String(a.name).localeCompare(String(b.name),undefined,{sensitivity:'base'}));
return head+`<div class="pgrid">${SP.map(card).join('')}${un}</div>`}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='pjSort'){PJSORT=e.target.value;draw(true)}});
function projForm(p){p=p||{};return `<label class="f" for="jN">${t('pj_name')}</label><input id="jN" value="${esc(p.name||'')}" autocomplete="off" placeholder="Rahim website"><label class="f" for="jP">${t('pj_person')}</label><input id="jP" value="${esc(p.person||'')}" autocomplete="off" placeholder="Rahim"><label class="f" for="jT">${t('pj_note')}</label><input id="jT" value="${esc(p.note||'')}" autocomplete="off">`}
function rowsBar(list,label,max){max=max||Math.max(1,...list.map(r=>r.requests));return list.length?list.map(r=>`<div class="brow"><div class="bl">${label(r)}</div><div class="bb"><i style="width:${Math.max(2,r.requests/max*100)}%"></i></div><div class="bn"><b>${num(r.requests)}</b> <span class="mu small">· ${num(r.tokens)} ${t('pj_tok')}</span></div></div>`).join(''):'<span class="mu">—</span>'}
function projDetail(d){const s=d.summary,p=(S.projects||[]).find(x=>x.id===d.project.id)||{},lim=S.capacity&&S.capacity.total.text&&S.capacity.total.text.limit;
const tile=(l,v,sub)=>`<div class="ctile"><div class="mu small">${l}</div><div class="cbig">${v}</div><div class="mu small">${sub||''}</div></div>`;
const secs=k=>k.providers?k.providers.split(',').map(x=>pName(x)).join(' + '):t('tk_allsec');
const days=[7,30,90].map(n=>`<button data-a="pjdays" data-id="${d.project.id}" data-d="${n}" class="${d.days===n?'on':''}">${n} ${LANG==='bn'?'দিন':'days'}</button>`).join('');
return `<div class="h" style="display:flex;align-items:center;gap:8px;margin:6px 0 12px">${d.project.person?`<span class="pill ac">${t('pj_for')} ${esc(d.project.person)}</span>`:''}${d.project.note?`<span class="mu small">${esc(d.project.note)}</span>`:''}<span class="sp" style="flex:1"></span><div class="seg">${days}</div></div>
<div class="ctiles wide">${tile(t('pj_req'),num(s.requests),`${t('pj_today')}: ${num(p.today||0)}${lim&&p.today?' · '+(p.today/lim*100).toFixed(1)+'% '+t('pj_oflimit'):''}`)}${tile(t('pj_tok'),num(s.tokens),`${num(s.prompt_tokens)} ${t('pj_in')} · ${num(s.output_tokens)} ${t('pj_out')}`)}${tile(t('pj_failed'),num(s.failed),'')}${tile(t('pj_avg'),(s.avg_ms/1000).toFixed(1)+'s','')}${tile(t('pj_cost'),'$0',t('pj_free'))}</div>
<div class="dgrid"><div><div class="dh2">${t('pj_bysec')}</div>${rowsBar(d.by_section,r=>{const lim=S.capacity&&S.capacity.sections?.find(c=>c.id===r.provider)?.kinds?.text?.limit;return esc(r.name)+(lim?` <span class="mu small">(${t('pj_limday')} ${num(lim)}/${t('pj_perday')})</span>`:'')})}</div><div><div class="dh2">${t('pj_bymodel')}</div>${rowsBar(d.by_model,r=>`<span class="mono">${esc(r.model)}</span>`)}</div></div>
<div class="dh2">${t('pj_bykey')}</div>${d.by_key.length?d.by_key.map(k=>`<div class="log"><span class="ic">${I('bot')}</span><div><b>${esc(k.name)}</b> <span class="mono mu">hub_…${esc(k.tail)}</span><div class="mu small">${esc(secs(k))} · ${t('pj_last')}: ${k.last_used?ago(k.last_used):t('never')}</div></div><span class="tm">${num(k.requests)} ${t('pj_req')} · ${num(k.tokens)} ${t('pj_tok')}</span></div>`).join(''):'<span class="mu">—</span>'}
<div class="dh2">${t('pj_byday')}</div>${rowsBar(d.by_day,r=>esc(r.day))}
${d.failed.length?`<div class="dh2">${t('pj_fails')}</div><div class="pm">${d.failed.map(f=>`<span class="pmc">${esc(f.outcome)} <b>${num(f.n)}</b></span>`).join('')}</div>`:''}`}
async function openProject(id,days){const r=await api('/api/project/detail',{id,days});if(!r.ok){toast(r.d.error,'bad');return}modal(esc(r.d.project.name),projDetail(r.d),`<button class="btn sec" data-a="pjcsv" data-id="${esc(id)}" data-d="${esc(String(r.d.days||days||''))}">${t('pj_csv')}</button><button class="btn sec" data-a="pjkey" data-id="${id}">${I('plus')}${t('pj_newkey')}</button><button class="btn" data-a="cancel">OK</button>`,true)}
/* ---------- a key's project and sections ---------- */
function tkProj(k){const n=projName(k.project_id),sec=k.providers?k.providers.split(',').map(x=>pName(x)).join(' + '):'';
return (n?` <span class="pill ac">${I('folder')} ${esc(n)}</span>`:'')+(sec?` <span class="pill wait">${t('tk_onlysec')} ${esc(sec)}</span>`:'')}
function tkProjFields(k){k=k||{};const owner=k.user_id||ME.id,PJ=(S.projects||[]).filter(p=>p.user_id===owner),al=new Set((k.providers||'').split(',').filter(Boolean)),all=!al.size;
return `<label class="f" for="tP">${t('tk_proj')}</label><select id="tP" data-owner="${+owner||''}"><option value="">${t('tk_pick')}</option>${PJ.map(p=>`<option value="${p.id}" ${k.project_id===p.id?'selected':''}>${esc(p.name)}${p.person?' · '+esc(p.person):''}</option>`).join('')}<option value="new">${t('tk_newproj')}</option></select>
<div id="tPnew" style="display:none;grid-template-columns:1fr 1fr;gap:8px 12px"><div><label class="f" for="tPn">${t('pj_name')}</label><input id="tPn" autocomplete="off" placeholder="Rahim website"></div><div><label class="f" for="tPp">${t('pj_person')}</label><input id="tPp" autocomplete="off" placeholder="Rahim"></div></div>
<label class="f" style="margin-top:12px">${t('tk_secs')}</label><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><label class="chk" style="margin:6px 0"><input type="checkbox" id="tSall" ${all?'checked':''}> <span>${t('tk_allsec')}</span></label><span class="sp" style="flex:1"></span><button type="button" class="btn ghost sm" data-a="tsonly" data-p="gemini">${t('tk_onlyg')}</button></div>
<div class="secs" id="tSl">${(S.sections||[]).map(x=>`<label class="chk"><input type="checkbox" class="tS" value="${esc(x.id)}" ${all||al.has(x.id)?'checked':''} ${all?'disabled':''}> <span>${esc(x.name)}${(()=>{const L=S.capacity&&(((S.capacity.sections||[]).find(c=>c.id===x.id)||{}).kinds?.text?.limit);return L?' <span class="mu small">· '+num(L)+'/day</span>':''})()}${x.enabled?'':' <span class="mu">('+t('off')+')</span>'}</span></label>`).join('')}</div>`}
function tkProjData(){const pv=$('#tP')?$('#tP').value:'';const o=pv==='new'?{project:$('#tPn').value,person:$('#tPp').value}:pv?{project_id:+pv}:{};
if($('#tSall'))o.providers=$('#tSall').checked?'all':[...document.querySelectorAll('.tS:checked')].map(x=>x.value);return o}
document.addEventListener('change',e=>{if(e.target.id==='tP'){const n=$('#tPnew');if(n)n.style.display=e.target.value==='new'?'grid':'none';if(e.target.value==='new')$('#tPn').focus()}
if(e.target.id==='tSall')document.querySelectorAll('.tS').forEach(x=>{x.disabled=e.target.checked;if(e.target.checked)x.checked=true})});
/* ---------- providers (admin) ---------- */
const PNAME={gemini:'Google Gemini',vertex:'Google Vertex AI',nvidia:'NVIDIA NIM',aihubmix:'AIHubMix',openrouter:'OpenRouter',vaaya:'Vaaya',runcrate:'Runcrate',groq:'Groq',ovh:'OVHcloud',kilo:'Kilo Gateway'};
const pName=id=>{const p=((S&&S.admin&&S.admin.providers)||(S&&S.sections)||[]).find(x=>x.id===id);return p?p.name:PNAME[id]||id};
const HUE=id=>{let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))%360;return h};
const SCORE=m=>m.score!=null?`<span class="score ${m.score<20?'lo':''}" title="${esc(t('md_score'))}">${m.score}</span>`:'';
const safeUrl=u=>/^https:\/\/[^\s"'<>]+$/.test(u||'')?u:'';
function provSummaryCard(A){const P=A.providers.filter(p=>p.id!=='gemini');if(!P.length)return '';const on=P.filter(p=>p.enabled&&p.ready);
return `<div class="card"><div class="h"><b>${t('ov_prov')}</b>${TIP('pv_help')}<span class="sp"></span><span class="tally">${SD('ok',on.length+' / '+P.length+' '+t('pv_s_ready'))}</span><button class="btn sec sm" data-tab="prov">${t('pv_manage')}</button></div><div class="ktiles">${P.map(p=>`<div class="ktile ${p.enabled&&p.ready?'':'l1'}"><div class="kt1"><span class="dotst ${!p.enabled?'':p.ready?'ok':'wait'}"></span><b>${esc(p.name)}</b><span class="mono mu">${p.models.length}</span></div><div class="kt2">${!p.enabled?t('pv_off'):!p.ready?t('pv_needkey'):p.keyless?t('pv_keyless'):p.keys.length+' key · '+num(p.keys.reduce((a,k)=>a+k.today,0))+' '+t('u_today')}</div></div>`).join('')}</div></div>`}
function provTab(){const sw=`<div class="seg" style="margin-bottom:16px"><button data-a="pvview" data-v="mine" class="${PVV==='free'?'':'on'}" aria-pressed="${PVV==='free'?'false':'true'}">${I('layers')} ${t('fr_mine')}</button><button data-a="pvview" data-v="free" class="${PVV==='free'?'on':''}" aria-pressed="${PVV==='free'?'true':'false'}">${I('gauge')} ${t('fr_tab')}</button></div>`;
if(PVV==='free')return sw+freeView();
return sw+provMine()}
function provMine(){const A=S.admin,P=A.providers,byN=Object.fromEntries(A.models.map(m=>[m.name,m]));
const gem=P.find(p=>p.id==='gemini'),others=P.filter(p=>p.id!=='gemini');
const best=p=>Math.max(0,...p.models.map(n=>(byN[n]||{}).score||0));
others.sort((a,b)=>(b.enabled&&b.ready)-(a.enabled&&a.ready)||best(b)-best(a));
const usable=S.availability.models.filter(m=>m.kind==='text'&&(m.provider||'gemini')!=='gemini').length;
const st=(c,i,n,l)=>`<div class="card stat ${c}"><div class="ic">${I(i)}</div><div><div class="n">${n}</div><div class="l">${l}</div></div></div>`;
const stats=`<div class="grid stats">${st('ok','check',others.filter(p=>p.enabled&&p.ready).length+' / '+others.length,t('pv_s_ready'))}${st('ac','cpu',usable,t('pv_s_models'))}${st('inu','bolt',others.filter(p=>p.keyless).length,t('pv_s_free'))}${st('wait','key',others.filter(p=>!p.keyless&&!p.ready).length,t('pv_s_need'))}</div>`;
const chips=ms=>`<div class="pm">${ms.map(m=>`<span class="pmc ${m.enabled&&!m.dead?'':'dead'}" title="${esc(m.upstream||m.name)}">${esc(m.label||m.name)}${SCORE(m)}${(m.caps||'').includes('image')?I('image'):''}</span>`).join('')}</div>`;
const card=p=>{const ms=p.models.map(n=>byN[n]).filter(Boolean).sort((a,b)=>(b.score||0)-(a.score||0)),su=safeUrl(p.signup);
const pill=!p.enabled?`<span class="pill off">${t('pv_off')}</span>`:p.ready?`<span class="pill ok">${t('pv_ready')}</span>`:`<span class="pill wait">${t('pv_needkey')}</span>`;
const keys=p.keyless?`<div class="pk">${I('check')}<span>${t('pv_keyless')}</span></div>`:p.keys.map(k=>`<div class="pk"><span class="sdot ${k.status==='rejected'?'bad':k.enabled?'ok':''}"></span><b>${esc(k.label||'Key')}</b><span class="mono mu">…${esc(k.tail)}</span>${k.status==='rejected'?`<span class="pill bad">${t('rejected')}</span>`:`<span class="mu">${num(k.today)} ${t('u_today')}</span>`}<span class="sp"></span><button class="btn ghost sm" data-a="pvprobe" data-id="${k.id}">${t('pv_test')}</button><button class="btn ghost sm" data-a="tog" data-id="${k.id}" data-v="${k.enabled?0:1}">${k.enabled?t('turnoff'):t('turnon')}</button><button class="btn ghost sm d" data-a="del" data-id="${k.id}">${t('del')}</button></div>`).join('');
return `<div class="prov ${p.enabled?'':'off'}"><div class="ph"><div class="pav" style="background:hsl(${HUE(p.id)} 58% 46%)">${esc(p.name[0].toUpperCase())}</div><div style="min-width:0;flex:1"><b>${esc(p.name)}</b> ${pill}<span class="who">${p.style==='vertex'?'Vertex AI':p.custom?t('pv_own')+' · OpenAI-compatible':'OpenAI-compatible'} · ${ms.length} ${ms.length===1?t('pv_model1'):t('pv_models')}</span></div><button class="switch ${p.enabled?'on':''}" data-a="pvtog" data-p="${esc(p.id)}" data-v="${p.enabled?0:1}" role="switch" aria-checked="${p.enabled}" aria-label="${esc(p.name)}"></button></div>
${p.note?`<p class="note">${esc(p.note)}</p>`:''}${chips(ms)}${limLine(p.id)}${keys}
<div class="pf">${su?`<a class="btn sec sm" href="${esc(su)}" target="_blank" rel="noopener noreferrer">${I('ext')}${t('pv_signup')}</a>`:''}${p.keyless?'':`<button class="btn sm" data-a="pvadd" data-p="${esc(p.id)}">${I('plus')}${t('pv_addkey')}</button>`}${p.custom?`<span class="sp"></span><button class="btn ghost sm" data-a="pvown" data-p="${esc(p.id)}">${t('edit')}</button><button class="btn ghost sm d" data-a="pvdel" data-p="${esc(p.id)}">${t('del')}</button>`:''}</div></div>`};
const gms=gem?gem.models.map(n=>byN[n]).filter(m=>m&&m.kind==='text').sort((a,b)=>(b.score||0)-(a.score||0)):[];
const gcard=gem?`<div class="prov"><div class="ph"><div class="pav" style="background:linear-gradient(135deg,var(--ac),var(--ac2))">G</div><div style="min-width:0;flex:1"><b>${esc(gem.name)}</b> <span class="pill ac">${t('pv_first')}</span><span class="who">${A.profiles.length} ${t('pv_gemkeys')} · ${gms.length} ${t('pv_models')}</span></div></div><p class="note">${t('pv_gem')}</p>${chips(gms)}${limLine('gemini')}<div class="pf"><button class="btn sm" data-tab="keys">${I('key')}${t('pv_gemkeys')}</button></div></div>`:'';
return stats+`<div class="banner info" style="margin-bottom:16px">${I('info')}<div>${t('pv_banner')}</div></div>
<div class="card" style="padding:14px 18px;margin-bottom:16px"><div class="h" style="margin:0"><b>${t('pv_h')}</b>${TIP('pv_help')}<span class="sp"></span><button class="btn sec" data-a="pvown">${I('plus')}${t('pv_custom')}</button></div></div>
<div class="pgrid">${gcard}${others.map(card).join('')}</div>`}
function modelsTab(){const M=S.admin.models,G=M.filter(m=>(m.provider||'gemini')==='gemini'),O=M.filter(m=>(m.provider||'gemini')!=='gemini').sort((a,b)=>(b.score||0)-(a.score||0)||a.name.localeCompare(b.name));
const sw=m=>`<button class="switch ${m.enabled?'on':''}" data-a="mtog" data-n="${esc(m.name)}" data-v="${m.enabled?0:1}" role="switch" aria-checked="${m.enabled}" aria-label="${esc(m.name)}"></button>`;
const sc=m=>SCORE(m)||'<span class="mu">—</span>';
return `<div class="card"><div class="h"><b>${t('md_gem')}</b>${TIP('md_help')}<span class="sp"></span><button class="btn sec" data-a="disc">${t('disc')}</button><button class="btn" data-a="addm">${t('md_add')}</button></div><div class="scroll"><table><tr><th>Model</th><th>${t('md_kind')}</th><th>${t('md_score')}</th><th>rpd</th><th>rpm</th><th></th></tr>${G.map(m=>`<tr><td><span class="mono">${esc(m.name)}</span> ${m.enabled?'':`<span class="pill off">${t('off')}</span>`}${m.dead?` <span class="pill wait">${t('unavail')}</span>`:''}</td><td class="kind">${KIND(m.kind)}</td><td>${sc(m)}</td><td>${m.rpd||`<span class="mu">${t('unknown')}</span>`}</td><td>${m.rpm||`<span class="mu">${t('unknown')}</span>`}</td><td style="text-align:right;white-space:nowrap"><button class="btn ghost sm" data-a="editm" data-n="${esc(m.name)}">${t('edit')}</button> <button class="btn ghost sm d" data-a="delm" data-n="${esc(m.name)}">${t('del')}</button></td></tr>`).join('')}</table></div></div>
${O.length?`<div class="card"><div class="h"><b>${t('md_other')} (${O.length})</b>${TIP('md_other_h')}<span class="sp"></span><button class="btn sec sm" data-tab="prov">${t('pv_manage')}</button></div><div class="scroll"><table><tr><th>Model</th><th>${t('md_prov')}</th><th>${t('md_score')}</th><th>${t('md_sees')}</th><th>${t('md_on')}</th></tr>${O.map(m=>`<tr><td><b>${esc(m.label||m.name)}</b>${m.dead?` <span class="pill wait">${t('unavail')}</span>`:''}<span class="who mono">${esc(m.name)}</span></td><td>${esc(pName(m.provider))}</td><td>${sc(m)}</td><td class="kind">${(m.caps||'').includes('image')?I('image')+' '+t('md_img'):I('text')+' '+t('md_text')}</td><td>${sw(m)}</td></tr>`).join('')}</table></div></div>`:''}`}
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
let ATT=[];
const chatModels=()=>S.availability.models.filter(m=>m.kind==='text');
const mLabel=m=>m.label||m.name;
function modelPicker(){const ms=chatModels(),g={};for(const m of ms)(g[m.provider||'gemini']=g[m.provider||'gemini']||[]).push(m);
const top=p=>Math.max(0,...g[p].map(x=>x.score||0));
const opt=m=>`<option value="${esc(m.name)}">${esc(mLabel(m))}${m.score!=null?' · '+m.score:''}${(m.caps||'').includes('image')?' · '+t('ch_img'):''}${m.working?'':' · '+t('ch_busy')}</option>`;
return `<select id="chm" aria-label="${t('ch_model')}"><optgroup label="${t('ch_pick')}"><option value="auto">${t('ch_auto')}</option><option value="best">${t('ch_best')}</option></optgroup>${Object.keys(g).sort((a,b)=>(a==='gemini'?-1:b==='gemini'?1:0)||top(b)-top(a)).map(p=>`<optgroup label="${esc(pName(p))}">${g[p].sort((a,b)=>(b.score||0)-(a.score||0)).map(opt).join('')}</optgroup>`).join('')}</select>`}
function chatTab(){return `<div class="card chat"><div class="bar2"><span class="mu small">${t('ch_model')}</span>${modelPicker()}<span class="mu small" id="chinfo"></span><span class="sp"></span><button class="btn ghost sm" data-a="chclear">${I('plus')}${t('ch_clear')}</button></div>
<div class="msgs" id="msgs"></div><div class="compose"><div class="attach" id="atts"></div><div class="crow"><input type="file" id="chf" multiple hidden accept="image/*,video/*,audio/*,application/pdf,text/*"><button class="btn sec icon" data-a="chatt" title="${t('ch_attach')}" aria-label="${t('ch_attach')}">${I('clip')}</button><button class="btn sec icon" data-a="chyt" title="${t('ch_yt')}" aria-label="${t('ch_yt')}">${I('video')}</button><textarea id="chin" placeholder="${t('ch_ph')}"></textarea><button class="btn pri" id="chsend">${I('send')}${t('ch_send')}</button></div><div class="hint" style="margin:0">${t('ch_note')}</div></div></div>`}
// small safe markdown: code blocks, inline code, bold, italics, lists, headings
function md(src){return String(src).split('```').map((p,i)=>{if(i%2)return `<pre>${esc(p.replace(/^[\w+-]*\n/,''))}</pre>`;
let out='',list=null;const close=()=>{if(list){out+=`</${list}>`;list=null}};
const inl=x=>x.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*/g,'$1<i>$2</i>');
for(const l of esc(p).split('\n')){let m;
if((m=l.match(/^\s*[-*•]\s+(.*)/))){if(list!=='ul'){close();out+='<ul>';list='ul'}out+=`<li>${inl(m[1])}</li>`}
else if((m=l.match(/^\s*\d+[.)]\s+(.*)/))){if(list!=='ol'){close();out+='<ol>';list='ol'}out+=`<li>${inl(m[1])}</li>`}
else{close();if((m=l.match(/^#{1,4}\s+(.*)/)))out+=`<p><b>${inl(m[1])}</b></p>`;else if(l.trim())out+=`<p>${inl(l)}</p>`}}
close();return out}).join('')}
const attIco=f=>I(f.url?'video':/^image/.test(f.mime||'')?'image':/^(video|audio)/.test(f.mime||'')?'video':'clip');
function chatMsgs(){const box=$('#msgs');if(!box)return;const items=CHAT.length?CHAT:[{role:'model',text:t('ch_hello'),hello:true}];
box.innerHTML=items.map(m=>m.role==='error'?`<div class="msg e">${esc(m.text)}</div>`:`<div class="msg ${m.role==='user'?'u':'m'}">${m.files&&m.files.length?`<div class="att">${m.files.map(f=>`<span>${attIco(f)}${esc(f.name||'file')}</span>`).join('')}</div>`:''}${m.role==='user'?esc(m.text).replace(/\n/g,'<br>'):md(m.text)}${m.meta?`<span class="meta">${esc(m.meta)}</span>`:''}</div>`).join('')+(SENDING?'<div class="msg m typing"><span></span><span></span><span></span></div>':'');box.scrollTop=box.scrollHeight}
function drawAtt(){const box=$('#atts');if(box)box.innerHTML=ATT.map((f,i)=>`<span class="achip">${attIco(f)}<span title="${esc(f.name)}">${esc(f.name)}</span>${f.kind==='upload'&&f.state!=='ACTIVE'?(f.state==='FAILED'?`<b class="lowp">${t('ch_fail')}</b>`:f.pct<100?`<span class="prog"><i style="width:${f.pct}%"></i></span>`:`<span class="mu">${t('ch_prep')}</span>`):''}<button data-a="chrm" data-id="${i}" aria-label="${t('del')}">${I('x')}</button></span>`).join('');
const s=$('#chsend');if(s)s.disabled=SENDING||ATT.some(f=>f.kind==='upload'&&f.state!=='ACTIVE')}
function chInfo(){const el=$('#chinfo');if(!el)return;const m=chatModels().find(x=>x.name===CHATM),pv=m&&(m.provider||'gemini');
el.textContent=CHATM==='auto'?t('ch_auto_h'):CHATM==='best'?t('ch_best_h'):m?[pName(pv),m.score!=null?t('md_score')+' '+m.score:'',(m.caps||'').includes('image')||pv==='gemini'||pv==='vertex'?t('ch_img'):'',pv==='gemini'||pv==='vertex'?t('ch_vid'):''].filter(Boolean).join(' · '):''}
const readB64=file=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=no;r.readAsDataURL(file)});
// pictures and text go inline (small); video, audio, PDF and big files are uploaded to Google in pieces first
async function addFiles(list){for(const file of list){const mime=file.type||'';
if(!/^(image|video|audio|text)\/[\w.+-]+$/.test(mime)&&mime!=='application/pdf'){toast(t('ch_kind')+': '+file.name,'bad');continue}
if(file.size>2e9){toast(t('ch_big'),'bad');continue}
const inl=ATT.filter(f=>f.kind==='inline').reduce((a,f)=>a+f.size,0);
if(/^(image|text)\//.test(mime)&&file.size<=2.5e6&&inl+file.size<=3e6){ATT.push({kind:'inline',name:file.name,mime,size:file.size,data:await readB64(file)});drawAtt();continue}
const f={kind:'upload',name:file.name,mime,size:file.size,pct:0,state:'uploading'};ATT.push(f);drawAtt();uploadFile(file,f)}}
const wait=ms=>new Promise(z=>setTimeout(z,ms));
async function uploadFile(file,f){try{const r=await api('/api/upload/start',{mime:f.mime,size:file.size,name:file.name});if(!r.ok)throw new Error(r.d.error);f.id=r.d.id;const C=r.d.chunk;
for(let off=0;off<file.size;off+=C){if(!ATT.includes(f))return;
for(let tries=1;;tries++){const res=await fetch(`/api/upload/chunk?id=${encodeURIComponent(f.id)}&offset=${off}`,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:file.slice(off,off+C)}).catch(()=>null);
const j=res?await res.json().catch(()=>({})):{};
if(res&&res.ok){if(j.done)f.state=j.state||'PROCESSING';break}
if(res&&res.status===409&&j.received>off)break; // that piece did arrive, only the answer was lost
if(tries>=3)throw new Error(j.error||t('err_net'));await wait(1500*tries)}
f.pct=Math.min(100,Math.round((off+C)/file.size*100));drawAtt()}
f.pct=100;drawAtt();
while(f.state!=='ACTIVE'&&f.state!=='FAILED'&&ATT.includes(f)){await wait(3000);const s=await api('/api/upload/status?id='+encodeURIComponent(f.id));if(s.ok)f.state=s.d.state;drawAtt()}
}catch(e){f.state='FAILED';toast(e.message||t('ch_fail'),'bad');drawAtt()}}
function chatAfter(){chatMsgs();drawAtt();const sel=$('#chm');if(sel){if(![...sel.options].some(o=>o.value===CHATM))CHATM='auto';sel.value=CHATM;chInfo()}
const inp=$('#chin');if(!inp)return;inp.focus();
inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendChat()}});
inp.addEventListener('input',()=>{inp.style.height='46px';inp.style.height=Math.min(180,inp.scrollHeight)+'px'});
inp.addEventListener('paste',e=>{const fs=[...((e.clipboardData&&e.clipboardData.files)||[])];if(fs.length){e.preventDefault();addFiles(fs)}});
$('#chsend').onclick=sendChat;sel.onchange=()=>{CHATM=sel.value;localStorage.setItem('hubChatModel',CHATM);chInfo()};
$('#chf').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};
const box=$('.chat');box.addEventListener('dragover',e=>e.preventDefault());box.addEventListener('drop',e=>{e.preventDefault();addFiles([...e.dataTransfer.files])})}
function saveChat(){try{sessionStorage.setItem('hubChat',JSON.stringify(CHAT.slice(-60).map(m=>m.files?{...m,files:m.files.map(({data,...f})=>f)}:m)))}catch(e){}}
async function sendChat(){const inp=$('#chin');const text=inp.value.trim();if((!text&&!ATT.length)||SENDING)return;
if(ATT.some(f=>f.kind==='upload'&&f.state!=='ACTIVE')){toast(t('ch_wait'),'bad');return}
const files=ATT.map(f=>f.kind==='yt'?{url:f.url,name:f.name}:f.kind==='upload'?{upload:f.id,name:f.name,mime:f.mime}:{mime:f.mime,data:f.data,name:f.name});
inp.value='';inp.style.height='46px';ATT=[];CHAT.push({role:'user',text,files});SENDING=true;chatMsgs();drawAtt();
const last=CHAT.length-1;
// earlier pictures are not sent again (keeps requests small); uploaded videos and YouTube links stay in the conversation
const hist=CHAT.map((m,i)=>[m,i]).filter(([m])=>m.role==='user'||m.role==='model').slice(-30).map(([m,i])=>({role:m.role,text:m.text,files:(m.files||[]).filter(f=>i===last||!f.data).filter(f=>f.data||f.upload||f.url).map(f=>f.data?{mime:f.mime,data:f.data}:f.upload?{upload:f.upload}:{url:f.url})}));
const r=await api('/api/chat',{model:CHATM,messages:hist});SENDING=false;
if(r.ok){const h=r.d.hub||{};CHAT.push({role:'model',text:r.d.text||'(empty)',meta:`${h.model||''} · ${h.source==='own'?t('src_own'):t('src_pool')} · ${num(h.tokens)} ${t('tokens')}`})}
else CHAT.push({role:'error',text:(r.d.error||'error')+(r.d.alternatives&&r.d.alternatives.length?' → '+r.d.alternatives.join(', '):'')});
saveChat();chatMsgs();drawAtt();refresh()}
/* ---------- data ---------- */
let LATER=false;
async function refresh(){if(document.hidden)return;if(dlg.open&&ME){LATER=true;return}if(!ME||BUSY)return;LATER=false;const r=await api('/api/state');if(r.s===401){ME=null;S=null;loginView();return}if(r.ok){S=r.d;ME=S.user}draw()}
async function boot(){const r=await api('/api/me');if(r.ok){ME=r.d.user;const s=await api('/api/state');if(s.ok)S=s.d;shell()}else loginView()}
const fired=new Set();
function tick(){const n=Date.now()/1000;let hit=false;document.querySelectorAll('.cd').forEach(e=>{const u=+e.dataset.u,left=u-n;e.textContent=dur(left);if(left<=0&&!fired.has(u)){fired.add(u);hit=true}});if(hit)setTimeout(refresh,1500)}
setInterval(tick,1000);setInterval(refresh,20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
/* ---------- actions ---------- */
document.addEventListener('click',async e=>{
const tb=e.target.closest('[data-tab]');if(tb){TAB=tb.dataset.tab;if(TAB==='reqlog')LOGS=null;localStorage.setItem('hubTab',TAB);shell();return}
const sn=e.target.closest('[data-snip]');if(sn){SNIP=sn.dataset.snip;localStorage.setItem('hubSnip',SNIP);draw(true);return}
if(e.target.closest('#lang')){LANG=LANG==='bn'?'en':'bn';localStorage.setItem('hubLang',LANG);ME?shell():loginView();return}
if(e.target.closest('#probe')){const b=e.target.closest('#probe');b.disabled=true;BUSY=true;const P=S.admin.profiles;let good=0,lim=0,bad=0,fin=0;
b.textContent=`${t('checking')}…`;
// every key at once; each key checks its models in parallel on the server
await Promise.all(P.map(async p=>{const r=await api('/api/admin/keys.probe',{id:p.id});fin++;b.textContent=`${t('checking')} ${fin}/${P.length}…`;
if(r.ok)for(const x of r.d.results){if(x.outcome==='ok')good++;else if(x.outcome.startsWith('quota'))lim++;else if(x.outcome==='invalid_key')bad++}}));
BUSY=false;b.disabled=false;toast(`${t('checked')}: ${good} OK, ${lim} limit${bad?`, ${bad} rejected`:''}`,'good');refresh();return}
const a=e.target.closest('[data-a]');if(!a)return;const act=a.dataset.a,id=+a.dataset.id,P=S&&S.admin&&S.admin.profiles.find(p=>p.id===id);
const B=(c,l)=>`<button class="btn sec" data-a="cancel">${t('cancel')}</button><button class="btn ${c||''}" data-a="${l[0]}" ${l[2]||''}>${l[1]}</button>`;
const done=async(r,msg)=>{if(r.ok){closeModal();toast(msg||t('saved'),'good');await refresh()}else setErr(r.d.error)};
if(act==='pvtog'){const r=await api('/api/admin/providers.toggle',{id:a.dataset.p,enabled:!!+a.dataset.v});if(!r.ok)toast(r.d.error,'bad');await refresh();return}
if(act==='mtog'){const r=await api('/api/admin/models.toggle',{name:a.dataset.n,enabled:!!+a.dataset.v});if(!r.ok)toast(r.d.error,'bad');await refresh();return}
if(act==='pvadd'){const p=S.admin.providers.find(x=>x.id===a.dataset.p),su=safeUrl(p.signup);modal(t('pv_addkey')+' · '+esc(p.name),`<div class="hint">${t('pv_key_h')}</div>${su?`<p style="margin:8px 0 0"><a href="${esc(su)}" target="_blank" rel="noopener noreferrer">${I('ext')} ${esc(su)}</a></p>`:''}<label class="f">${t('m_label')}</label><input id="fL" autocomplete="off"><label class="f">${t('m_key')}</label><div class="inp"><input id="fK" type="password" class="mono" autocomplete="off" spellcheck="false"><button type="button" class="btn sec sm" data-a="eye">${t('show')}</button></div>`,B('',['dopvadd',t('verify'),`data-p="${esc(p.id)}"`]))}
if(act==='dopvadd')await busy(a,t('verifying'),async()=>done(await api('/api/admin/keys.add',{provider:a.dataset.p,label:$('#fL').value,key:$('#fK').value}),t('added')));
if(act==='pvprobe'){a.disabled=true;const r=await api('/api/admin/keys.probe',{id});a.disabled=false;if(r.ok){const R=r.d.results,okc=R.filter(x=>x.outcome==='ok').length;toast(`${t('pv_tested')}: ${okc}/${R.length} OK${R.some(x=>x.outcome==='invalid_key')?' · '+t('rejected'):''}`,okc?'good':'bad')}else toast(r.d.error,'bad');refresh();return}
if(act==='pvown'){const p=a.dataset.p?S.admin.providers.find(x=>x.id===a.dataset.p):null;
const ml=p?p.models.map(n=>S.admin.models.find(m=>m.name===n)).filter(Boolean).map(m=>[m.upstream||m.name,m.label||'',(m.caps||'').includes('image')?'image':''].join(' | ').replace(/( \| )+$/,'')).join('\n'):'';
modal(t('pv_custom'),`<div class="hint">${t('pv_custom_h')}</div><label class="f">${t('pv_name')}</label><input id="pN" value="${esc(p?p.name:'')}" ${p?'readonly':''} autocomplete="off"><label class="f">${t('pv_base')}</label><input id="pB" class="mono" value="${esc(p?p.base_url:'')}" placeholder="https://api.example.com/v1" autocomplete="off"><label class="f">${t('pv_mlist')}</label><textarea id="pM" class="mono" rows="5" spellcheck="false" placeholder="org/model-name:free | Model name | image">${esc(ml)}</textarea><div class="hint">${t('pv_mlist_h')}</div><label class="f">${t('pv_note')}</label><input id="pT" value="${esc(p?p.note:'')}" autocomplete="off"><label class="chk"><input id="pK" type="checkbox" ${p&&p.keyless?'checked':''}> <span>${t('pv_keyless_chk')}</span></label>`,B('',['dopvown',t('save'),p?`data-p="${esc(p.id)}"`:'']),true)}
if(act==='dopvown')await busy(a,'…',async()=>done(await api('/api/admin/providers.save',{id:a.dataset.p||undefined,name:$('#pN').value,base_url:$('#pB').value,models:$('#pM').value,note:$('#pT').value,keyless:$('#pK').checked})));
if(act==='pvdel'){modal(t('m_del'),`<p>${t('pv_del_t')}</p>`,B('danger',['dopvdel',t('del'),`data-p="${esc(a.dataset.p)}"`]))}
if(act==='dopvdel')await done(await api('/api/admin/providers.delete',{id:a.dataset.p}),t('deleted'));
if(act==='chatt'){$('#chf').click();return}
if(act==='chyt'){modal(t('ch_yt'),`<input id="yU" placeholder="https://www.youtube.com/watch?v=…" autocomplete="off">`,B('',['dochyt',t('ch_add')]))}
if(act==='dochyt'){const u=$('#yU').value.trim();if(!/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/\S+$/i.test(u)){setErr(t('ch_yt_bad'));return}ATT.push({kind:'yt',url:u,name:'YouTube · '+u.replace(/^https:\/\/(www\.|m\.)?/i,'').slice(0,36)});closeModal();drawAtt();const ci=$('#chin');if(ci)ci.focus();return}
if(act==='chrm'){ATT.splice(id,1);drawAtt();return}
if(act==='tsonly'){const al=$('#tSall');al.checked=false;document.querySelectorAll('.tS').forEach(x=>{x.disabled=false;x.checked=x.value===a.dataset.p});return}
if(act==='pvview'){PVV=a.dataset.v;draw();return}
if(act==='pvfree'){PVV='free';draw();setTimeout(()=>{const el=document.getElementById('fr-'+a.dataset.p);if(el){el.scrollIntoView({behavior:'smooth',block:'start'});el.classList.add('flash')}},60);return}
if(act==='pjcsv'){const pid=a.dataset.id,dd=Number(a.dataset.d)||undefined;const r=await api('/api/project/detail',{id:pid,days:dd});if(!r.ok){toast(r.d.error,'bad');return}const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"',L=[['day','requests','tokens','failed'].map(q).join(',')];(r.d.by_day||[]).forEach(x=>L.push([x.day,x.requests||0,x.tokens||0,x.failed||0].map(q).join(',')));L.push('');L.push(['model','requests','tokens'].map(q).join(','));(r.d.by_model||[]).forEach(x=>L.push([x.model,x.requests||0,x.tokens||0].map(q).join(',')));const bl=new Blob([L.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}),u=URL.createObjectURL(bl),ln=document.createElement('a');ln.href=u;ln.download=String((r.d.project&&r.d.project.name)||'project').replace(/[^\w.-]+/g,'_')+'-'+(r.d.days||dd||'all')+'d.csv';document.body.appendChild(ln);ln.click();ln.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);return}
if(act==='ksec'){KSEC=KSEC===a.dataset.p?'':a.dataset.p;draw();if(KSEC)setTimeout(()=>{const el=$('#ksopen');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})},60);return}
if(act==='pjnew'){modal(t('pj_new'),projForm(),B('',['dopj',t('save')]))}
if(act==='pjedit'){const p=S.projects.find(x=>x.id===+id);if(!p)return;modal(t('edit')+' · '+esc(p.name),projForm(p),B('',['dopj',t('save'),`data-id="${id}"`]))}
if(act==='dopj')await busy(a,'…',async()=>done(await api(id?'/api/project/update':'/api/project/create',{id:id||undefined,name:$('#jN').value,person:$('#jP').value,note:$('#jT').value})));
if(act==='pjdel'){const p=S.projects.find(x=>x.id===+id);if(!p)return;modal(t('m_del')+' · '+esc(p.name),`<p>${t('pj_del_t')}</p><p class="mu">${nK(p.keys)}</p>`,B('danger',['dopjdel',t('del'),`data-id="${id}"`]))}
if(act==='dopjdel')await done(await api('/api/project/delete',{id}),t('deleted'));
if(act==='pjdetail'){await openProject(id,30);return}
if(act==='pjdays'){await openProject(id,+a.dataset.d);return}
if(act==='pvlim'){const x=S.capacity&&S.capacity.sections.find(c=>c.id===a.dataset.p);if(!x)return;modal(t('lim_h')+' · '+esc(x.name),`<label class="f">${t('lim_per')}</label><select id="lP"><option value="model" ${x.per!=='key'?'selected':''}>${t('lim_model')}</option><option value="key" ${x.per==='key'?'selected':''}>${t('lim_key')}</option></select>
<label class="f">${t('lim_rpd')}</label><input id="lD" type="number" min="0" value="${x.rpd??''}"><label class="f">${t('lim_rpm')}</label><input id="lM" type="number" min="0" value="${x.rpm??''}"><label class="f">${t('lim_tpd')}</label><input id="lT" type="number" min="0" value="${x.tpd??''}">`,B('',['dopvlim',t('save'),`data-p="${esc(x.id)}"`]))}
if(act==='dopvlim')await busy(a,'…',async()=>done(await api('/api/admin/providers.limits',{id:a.dataset.p,per:$('#lP').value,rpd:$('#lD').value,rpm:$('#lM').value,tpd:$('#lT').value})));
if(act==='logout'){ATT=[];await api('/api/logout',{});ME=null;S=null;CHAT=[];sessionStorage.removeItem('hubChat');loginView();return}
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
if(act==='addtk'||act==='pjkey'){const pid=act==='pjkey'?+id:null;modal(t('tk_add'),tkForm(pid?{project_id:pid,user_id:((S.projects||[]).find(p=>p.id===pid)||{}).user_id}:null),B('',['dotk',t('tk_create')]),true);return}
if(act==='tkpreset'){$('#tD').value=300;$('#tR').value=15;$('#tO').value=800;$('#tG').value=5;document.querySelectorAll('.tK').forEach(x=>x.checked=x.value==='text')}
if(act==='tkrules'){const k=(isAdmin()?S.admin.tokens:S.tokens).find(x=>x.id===+id);modal(t('tk_rules')+' · '+esc(k.name),tkForm(k),B('',['dotkrules',t('save'),`data-id="${id}"`]),true)}
if(act==='dotkrules')await busy(a,'…',async()=>done(await api('/api/token/update',{id:+id,...tkData()})));
if(act==='tkpause')await done(await api('/api/token/pause',{id:+id}));
if(act==='tkresume')await done(await api('/api/token/resume',{id:+id}));
if(act==='tkrotate'){modal(t('tk_rotate'),`<p>${t('tk_rotate_t')}</p>`,B('danger',['dotkrotate',t('tk_rotate'),`data-id="${id}"`]))}
if(act==='dotkrotate')await busy(a,'…',async()=>{const r=await api('/api/token/rotate',{id:+id});if(!r.ok){setErr(r.d.error);return}
modal(t('tk_done'),`<div class="banner" style="margin:6px 0">${I('alert')} ${t('tk_warn')}</div><div class="copyrow"><pre>${esc(r.d.token)}</pre><button class="btn sec sm" data-a="copyval" data-v="${esc(r.d.token)}">${t('copy')}</button></div>`,`<button class="btn" data-a="cancel">OK</button>`,true);refresh()});
if(act==='dotk')await busy(a,'…',async()=>{setErr('');const pv=$('#tP').value;if(!pv||(pv==='new'&&!$('#tPn').value.trim())){setErr(t('tk_need_proj'));return}if(!$('#tSall').checked&&!document.querySelector('.tS:checked')){setErr(t('tk_need_sec'));return}const r=await api('/api/token/create',tkData());if(!r.ok){setErr(r.d.error);return}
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
if(txt.includes('/'))return;const step=n=>{const k=Math.min(1,(n-t0)/d),e=1-Math.pow(1-k,3);el.textContent=k<1?Math.round(to*e).toLocaleString():txt;if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)})}
