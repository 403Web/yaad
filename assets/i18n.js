/* Persian / English. Persian is the source text and the dictionary key. Load in <head>, after the Bootstrap CSS. */
(function () {
  'use strict';
  var EN = {
  "یاد | نوروز به یاد تو": "Yaad | Nowruz, yaad of you",
  "یاد؛ سفره هفت‌سین مجازی نوروز. سفره‌ات را بچین، کد آن را برای دوستانت بفرست تا برات نامه بذارن و نامه‌ها رو با سال تحویل باز کن.": "Yaad: a virtual Haft-sin spread for Nowruz. Set yours up, send the code to your friends so they can leave you letters, and open them when the new year hits.",
  "یاد": "Yaad",
  "یاد | سفره هفت‌سین نوروزی": "Yaad | Nowruz Haft-sin spread",
  "نوروز برای دیگران نامه بگذار؛ سفره هفت‌سین خودت رو بچین و نامه‌های نوروزی دوستانت را دریافت کن.": "Leave letters for others this Nowruz; set up your own Haft-sin and get Nowruz letters from your friends.",
  "سفره هفت‌سین مجازی نوروز و نامه‌های نوروزی": "A virtual Nowruz Haft-sin and Nowruz letters",
  "باز کردن منو": "Open menu",
  "نوروز برای دیگران نامه بذار": "Leave your buddies a Nowruz note",
  "درخت شکوفه‌ی بهاری با شکوفه‌های صورتی، به سبک پیکسل‌آرت": "Pixel-art spring tree covered in pink blossoms",
  "سفره تو": "Your sofre",
  "پیدا کردن سفره": "Find a sofre",
  "تا سال تحویل و باز شدن نامه ها!": "Until the new year hits and the letters open!",
  "یه قهوه مهمونمون می‌کنی؟": "Wanna buy us a coffee?",
  "مرسی بابت حمایتت!": "Aww, you're the best!",
  "درحال انتقال…": "Off we go...",
  "نه بابا دستم خورد": "Oops, wrong button",
  "بستن": "Close",
  "ثبت‌نام": "Sign up",
  "ورود": "Sign in",
  "اسمت:": "Your name:",
  "ایمیلت:": "Your email:",
  "کد تایید:": "Verification code:",
  "ارسال کد": "Send me a code",
  "کد سفره دوستتو بده": "Drop your buddy's sofre code",
  "کد سفره:": "Sofre code:",
  "کد ۶ حرفیِ انگلیسی، مثل ABCDEF": "6 English letters, like ABCDEF",
  "کدت باید دقیق ۶ حرف باشه": "It's gotta be exactly 6 letters",
  "پیدا کردن": "Let's go",
  "منو": "Menu",
  "منوی اصلی": "Main menu",
  "اکانت": "Account",
  "سفره من": "My sofre",
  "جستجوی سفره": "Search sofres",
  "ساپورت": "Support",
  "خروج از حساب": "Sign out",
  "نام": "Name",
  "ایمیل": "Email",
  "کد سفره": "Sofre code",
  "برای ارتباط با پشتیبانی، این کد رو بده تا بتونیم اکانتت رو پیدا کنیم!": "Need help? Give us this code so we can find your account!",
  "اسم جدید:": "New name:",
  "بیخیال": "Never mind",
  "ذخیره": "Save",
  "جدی؟ اکانتت پاک شه دیگه برنمیگرده ها :(": "Seriously? Once your account's gone, it's not coming back :(",
  "نه بابا، شوخی کردم": "Nah, just kidding",
  "آره، پاکش کن": "Yep, wipe it",
  "تغییر نام": "Change name",
  "حذف اکانت": "Delete account",
  "تلگرام": "Telegram",
  "حرفی، ایده‌ای، گیر و گوری؟ بگو بهمون!": "Got something to say, an idea, a glitch? Tell us!",
  "حمایت از ما": "Support us",
  "سفره هفت‌سین | یاد": "Haft-sin | Yaad",
  "برای صاحب این سفره هفت‌سین نامه‌ی نوروزی بنویس و روی سفره بگذار؛ نامه‌ها با سال تحویل باز می‌شوند.": "Write a Nowruz letter to the owner of this Haft-sin and put it on the spread; letters open when the new year arrives.",
  "برای صاحب این سفره هفت‌سین نامه‌ی نوروزی بنویس.": "Write a Nowruz letter to the owner of this Haft-sin.",
  "هفت سین": "Haft-sin",
  "سفره هفت‌سین پیکسلی با سبزه، سمنو، سیب، سیر، سماق، سرکه، سنجد، آینه، شمع و ماهی قرمز": "Pixel-art Haft-sin spread with sprouts, samanu, apple, garlic, sumac, vinegar, oleaster, mirror, candle and goldfish",
  "فهرست نامه‌های روی سفره": "List of letters on the sofre",
  "فرستنده‌های نامه": "Letter senders",
  "برای دیدن نامه ها روشون کلیک کن!": "Tap the letters to see what's inside!",
  "وایسا دارم سفره رو می‌چینم…": "Hang on, setting up the sofre...",
  "ورود یا ثبت نام": "Sign in or sign up",
  "کد سفره‌ت:": "Your sofre code:",
  "کپی لینک": "Copy link",
  "نامه بنویس!": "Write them something!",
  "سفره خودت رو بچین!": "Set up your own sofre!",
  "تا سال تحویل و باز شدن نامه هات!": "Until the new year hits and your letters open!",
  "نامه": "Letter",
  "اسم فرستنده": "From",
  "مثلاً: سارا": "e.g. Sara",
  "متن نامه": "Your letter",
  "…سال نو مبارک! آرزو می‌کنم امسال": "...Happy Nowruz, buddy! I hope this year",
  "ارسال ناشناس": "Send it anonymously",
  "انصراف": "Cancel",
  "ارسال نامه": "Send it",
  "بستن نامه": "Close letter",
  "نامت:": "Your name:",
  "کد باید دقیقاً ۶ حرف بزرگ انگلیسی باشد.": "It has to be exactly 6 capital English letters.",
  "نام جدید:": "New name:",
  "بله، حذف کن": "Yes, delete it",
  "مثلاً: عباس": "e.g. Abbas",
  "عیدت مبارک!...": "Happy Nowruz! I miss you...",
  "این کد یا اشتباهه یا باطل شده :(": "That code's either wrong or expired :(",
  "کدت باطل شده :( یدونه جدیدشو بگیر": "Your code expired :( Grab a new one",
  "یه چند دیقه وایسا زیاد تلاش کردی": "Hold on a few minutes, that was a lot of tries",
  "کد نامعتبر است.": "That code isn't valid.",
  "مشکلی داریم :( بعدا دوباره تلاش کن": "Something's off :( Try again later",
  "ثانیه": "{n}s",
  "اسمتو نگفتی که!": "You didn't tell us your name!",
  "ایمیلت درست نیست.": "That email doesn't look right.",
  "ایمیلت رو بنویس.": "Type in your email.",
  "کد تایید باید ۶ کاراکتر باشه.": "The code needs to be 6 characters.",
  "سرور توکن ورود رو قبول نکرد :( دوباره تلاش کن.": "The server didn't accept the sign-in :( Try again.",
  "اکانتت درست شد! برای ورود کد جدیدی ک فرستادیم رو وارد کن": "Your account's ready! Enter the new code we sent you to sign in",
  "اومدی تو!": "You're in!",
  "یه ایمیل برات فرستادیم! اگه پیداش نکردی پوشه اسپم رو چک کن": "We sent you an email! check spam folder if you didn't find it",
  "کد رو فرستادیم؛ کدی که برات اومده رو وارد کن.": "We sent the code; type in the one you got.",
  "سرور توکن ورود رو برنگردوند :((((": "The server didn't send back a sign-in token :((((",
  "اسمت رو بنویس.": "Type your name.",
  "اسم جدیدت مبارک!": "Loving the new name!",
  "تا": "In",
  "ثانیه‌ی دیگر منتقل می‌شی…": "s",
  "در حال جستجو…": "Searching...",
  "این سفره رو پیدا نکردیم :(": "Couldn't find that sofre :(",
  "تلاش دوباره": "Try again",
  "هنوز کسی برات نامه نذاشته :( لینک سفره‌ات رو برای دوستات بفرست!": "Nothing yet :( Send your sofre link to your buddies!",
  "هنوز کسی نامه نذاشته :(": "No one's written anything yet :(",
  "نامه‌ها؛ یکی را بخوان": "Letters: pick one to read",
  "نامه‌ها با سال تحویل باز می‌شن": "Letters open when the new year hits",
  "کسانی که نامه گذاشتن": "Who left a letter",
  "ناشناس": "Anonymous",
  "فقط صاحب سفره می‌تونه نامه‌ها رو بخونه.": "Only the sofre owner can read the letters.",
  "نامه‌ها با سال تحویل باز می‌شن؛ کمی صبر کن!": "No rushing! Letters open when the new year hits.",
  "این نامه هنوز در دسترس نیست.": "This letter isn't available yet.",
  "از طرف: ناشناس": "From: Anonymous",
  "از طرف:": "From:",
  "اسمتو بنویس یا ارسال ناشناس رو بزن": "Type your name, or hit \"Send it anonymously\"",
  "یه چیزی بنویس دیگه :(": "C'mon, write something :(",
  "همین؟ یکم بیشتر بنویس :(": "That's it? Write a bit more :(",
  "داره میاد پیشمون...": "On its way to us...",
  "این سفره دیگه وجود نداره.": "This sofre doesn't exist anymore.",
  "نامت به سفره اضافه شد!": "Your letter's on the sofre!",
  "نامت رسید، ولی نتونستیم سفره رو اپدیت کنیم :(": "Your letter made it, but we couldn't refresh the sofre :(",
  "نامه‌هایی که برات گذاشتن این‌جاست": "The letters people left you are here",
  "برای": "Leave",
  "یه نامه بذار": " a letter",
  "سفره هفت‌سین": "Haft-sin",
  "| یاد": "| Yaad",
  "برای خوندن نامه‌ها روشون کلیک کن!": "Tap the letters to read them!",
  "نامه‌ها با سال تحویل باز می‌شن!": "Letters open when the new year hits!",
  "نامه‌ها رو فقط صاحب سفره می‌تونه بخونه.": "Only the sofre owner can read the letters.",
  "بیا تو یا ثبت‌نام کن تا سفره‌تو ببینی.": "Sign in or sign up to see your sofre.",
  "برای دیدن سفره خودت وارد شو.": "Sign in to see your sofre.",
  "دریافت سفره با خطا مواجه شد.": "Couldn't load the sofre.",
  "وارد شدی، ولی سرور اجازه‌ی دریافت سفره رو نداد.": "You're signed in, but the server won't let us load your sofre :(",
  "در حال تلاش مجدد…": "Trying again...",
  "لینک سفره در دسترس نیست.": "The sofre link isn't available :(",
  "لینک کپی شد": "Link copied",
  "لینک سفره کپی شد! برای دوستات بفرستش.": "Link copied! Now send it to your buddies.",
  "کپی لینک انجام نشد؛ دسترسی کلیپ‌بورد مرورگر را بررسی کن.": "Couldn't copy the link; check your browser's clipboard permission.",
  "درخواست نامعتبر است.": "That request isn't valid tho",
  "لطفاً دوباره وارد شو.": "Please sign in again.",
  "اجازه‌ی این کار رو نداری.": "You're not allowed to do that tho-",
  "پیدا نشد.": "Not found.",
  "نمیتونیم به سرور وصل بشیم :( نتتو یه چک بکن": "We can't reach the server :( Check your internet",
  "یه مشکل داریم تقصیر ماست :( یکم صبر کن": "Something broke on our end :( Give it a sec",
  "خطایی رخ داد.": "Something went wrong.",
  "{n} نامه برات گذاشتن!": "You've got {n} letter(s)!",
  "{n} نامه روی این سفره گذاشتن!": "{n} letter(s) on this sofre!",
  "{n} ثانیه": "{n}s",
  "تا {n} ثانیه‌ی دیگر منتقل می‌شی…": "Taking you there in {n}s...",
  "سفره هفت‌سین {n}": "{n}'s Haft-sin",
  "هفت سین ": "Haft-sin · ",
  "برای ": "Leave ",
  " یه نامه بذار": " a letter",
  "هنوز کسی نامه نذاشته :( ": "No one's written anything yet :("
};
  var lang = 'fa';
  try { if (localStorage.getItem('yaad.lang') === 'en') lang = 'en'; } catch (e) {}
  var en = lang === 'en';
  var has = function (s) { return Object.prototype.hasOwnProperty.call(EN, s); };
  window.YaadLang = { locale: en ? 'en-US' : 'fa-IR' };
  window.tr = function (s) { return en && has(s) ? EN[s] : s; };

  if (en) {
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
    var css = document.querySelector('link[href*="bootstrap.rtl.min.css"]');
    if (css) { css.removeAttribute('integrity'); css.href = css.href.replace('bootstrap.rtl.min.css', 'bootstrap.min.css'); }
  }

  /* Called once at the end of <body>: translates the static markup, before any user data is on the page. */
  window.YaadLang.apply = function () {
    var btn = document.getElementById('lang-btn');
    if (btn) btn.addEventListener('click', function () {
      try { localStorage.setItem('yaad.lang', en ? 'fa' : 'en'); } catch (e) { return; }
      location.reload();
    });
    if (!en) return;
    document.body.dir = 'ltr';
    var walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT), node;
    while ((node = walker.nextNode())) {
      var key = node.nodeValue.replace(/\s+/g, ' ').trim();
      if (has(key)) node.nodeValue = node.nodeValue.replace(node.nodeValue.trim(), function () { return EN[key]; });
    }
    ['alt', 'aria-label', 'placeholder', 'content', 'title'].forEach(function (name) {
      document.querySelectorAll('[' + name + ']').forEach(function (el) {
        var v = el.getAttribute(name);
        if (has(v)) el.setAttribute(name, EN[v]);
      });
    });
    var og = document.querySelector('meta[property="og:locale"]'); if (og) og.content = 'en_US';
  };
})();
