// SERIE W schedule data + renderer (plain JS port of the original React ScheduleBoard/NextSessionTicket)
// 開催予定はここだけ更新すれば、トップページ・ブログ記事内のすべてのスケジュール表示に反映されます。
(function () {
  var sessions = [
    { date: "2026-08-30", startTime: "17:00", endTime: "19:00", venue: "泉佐野市オークアリーナ", fee: "1名 ¥1,000" },
    { date: "2026-09-13", startTime: "17:00", endTime: "19:00", venue: "泉佐野市オークアリーナ", fee: "1名 ¥1,000" },
    { date: "2026-09-27", startTime: "15:00", endTime: "17:00", venue: "泉佐野市オークアリーナ", fee: "1名 ¥1,000" },
    { date: "2026-10-18", startTime: "17:00", endTime: "19:00", venue: "泉佐野市オークアリーナ", fee: "1名 ¥1,000", address: { streetAddress: "南中樫井428-1", addressLocality: "泉佐野市", addressRegion: "大阪府", postalCode: "598-0035", addressCountry: "JP" } },
    { date: "2026-10-31", startTime: "19:00", endTime: "21:00", venue: "泉佐野市オークアリーナ", fee: "1名 ¥1,000", address: { streetAddress: "南中樫井428-1", addressLocality: "泉佐野市", addressRegion: "大阪府", postalCode: "598-0035", addressCountry: "JP" } },
    { date: "2026-11-15", startTime: "15:00", endTime: "17:00", venue: "田尻", fee: "1名 ¥1,000" },
    { date: "2026-11-21", startTime: "19:00", endTime: "21:00", venue: "田尻", fee: "1名 ¥1,000" },
    { date: "2026-12-13", startTime: "15:00", endTime: "17:00", venue: "泉佐野市オークアリーナ", fee: "1名 ¥1,000", address: { streetAddress: "南中樫井428-1", addressLocality: "泉佐野市", addressRegion: "大阪府", postalCode: "598-0035", addressCountry: "JP" } },
    { date: "2026-12-19", startTime: "19:00", endTime: "21:00", venue: "泉佐野市オークアリーナ", fee: "1名 ¥1,000", address: { streetAddress: "南中樫井428-1", addressLocality: "泉佐野市", addressRegion: "大阪府", postalCode: "598-0035", addressCountry: "JP" } },
    { date: "2026-12-31", startTime: "08:00", endTime: "11:00", venue: "和泉スポーツヴィレッジ", fee: "1名 約¥1,000〜¥1,500", title: "西野チャレンジカップ蹴り納め", description: "フルコートサッカーを開催します。" },
    { date: "2027-01-10", startTime: "17:00", endTime: "19:00", venue: "泉佐野市オークアリーナ", fee: "1名 ¥1,000", address: { streetAddress: "南中樫井428-1", addressLocality: "泉佐野市", addressRegion: "大阪府", postalCode: "598-0035", addressCountry: "JP" } },
    { date: "2027-01-16", startTime: "19:00", endTime: "21:00", venue: "泉佐野市オークアリーナ", fee: "1名 ¥1,000", address: { streetAddress: "南中樫井428-1", addressLocality: "泉佐野市", addressRegion: "大阪府", postalCode: "598-0035", addressCountry: "JP" } },
    { date: "2027-01-24", startTime: "15:00", endTime: "17:00", venue: "泉佐野市オークアリーナ", fee: "1名 ¥1,000", address: { streetAddress: "南中樫井428-1", addressLocality: "泉佐野市", addressRegion: "大阪府", postalCode: "598-0035", addressCountry: "JP" } }
  ];

  var weekdays = ["日", "月", "火", "水", "木", "金", "土"];

  function getTodayInJapan() {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
  }

  function getDateParts(date) {
    var parts = date.split("-").map(Number);
    var weekday = weekdays[new Date(date + "T12:00:00+09:00").getDay()];
    return {
      year: parts[0],
      month: String(parts[1]).padStart(2, "0"),
      day: String(parts[2]).padStart(2, "0"),
      weekday: weekday
    };
  }

  function getUpcoming() {
    var today = getTodayInJapan();
    return sessions
      .filter(function (s) { return s.date >= today; })
      .sort(function (a, b) { return a.date.localeCompare(b.date); });
  }

  function el(tag, className, html) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function renderScheduleBoard(root) {
    var upcoming = getUpcoming();
    root.innerHTML = "";
    root.classList.add("schedule-board");
    root.setAttribute("aria-label", "今後の開催予定");

    var label = el("div", "schedule-label");
    label.innerHTML = "<span>UPCOMING</span><b>今後の開催予定</b>";
    root.appendChild(label);

    if (upcoming.length > 0) {
      upcoming.forEach(function (session, index) {
        var d = getDateParts(session.date);
        var row = el("div", "schedule-row");
        row.innerHTML =
          "<small>" + String(index + 1).padStart(2, "0") + "</small>" +
          "<strong><span>" + d.month + "</span>/" + d.day + "</strong>" +
          "<em>（" + d.weekday + "）</em>" +
          "<b>" + session.startTime + "–" + session.endTime + "</b>";
        if (session.title) {
          var note = el("div", "", session.title + "｜フルコートサッカー");
          note.style.gridColumn = "1 / -1";
          note.style.fontSize = "0.8rem";
          row.appendChild(note);
        }
        root.appendChild(row);
      });
    } else {
      var empty = el("div", "schedule-empty");
      empty.innerHTML = "<strong>次回日程は調整中です</strong><span>決まり次第、こちらでお知らせします。</span>";
      root.appendChild(empty);
    }
  }

  function renderNextSessionTicket(root) {
    var upcoming = getUpcoming();
    var next = upcoming[0];
    root.innerHTML = "";
    root.classList.add("session-ticket");

    var top = el("div", "ticket-top");
    top.innerHTML = "<span>NEXT SESSION</span><b>" + (next ? "ENTRY OPEN" : "COMING SOON") + "</b>";
    root.appendChild(top);

    var main = el("div", "ticket-main");
    var w = el("div", "ticket-w", "W");
    main.appendChild(w);

    if (next) {
      var d = getDateParts(next.date);
      var rows = [
        ["DATE", next.date.replaceAll("-", ".") + "（" + d.weekday + "）"],
        ["TIME", next.startTime + "–" + next.endTime],
        ["VENUE", next.venue],
        ["FEE", next.fee]
      ];
      if (next.title) rows.unshift(["EVENT", next.title], ["TYPE", "フルコートサッカー"]);
      rows.forEach(function (r) {
        var row = el("div", "", "<small>" + r[0] + "</small><strong>" + r[1] + "</strong>");
        main.appendChild(row);
      });
    } else {
      var pending = el("div", "ticket-pending", "<small>NEXT DATE</small><strong>次回日程は調整中</strong>");
      main.appendChild(pending);
    }
    root.appendChild(main);

    var link = el("a", "", "LINEで開催日を確認 <span>↗</span>");
    link.href = "https://lin.ee/b8IfUOO";
    link.target = "_blank";
    link.rel = "noreferrer";
    root.appendChild(link);
  }

  function renderScheduleList(root) {
    var upcoming = getUpcoming();
    root.innerHTML = "";
    root.setAttribute("aria-label", "SERIE Wの開催日程一覧");

    if (upcoming.length === 0) {
      var empty = el("div", "schedule-page-empty");
      empty.innerHTML = "<strong>次回日程は調整中です</strong><p>決まり次第、このページでお知らせします。LINEでもお気軽にお問い合わせください。</p>";
      root.appendChild(empty);
      return;
    }

    upcoming.forEach(function (session, index) {
      var d = getDateParts(session.date);
      var item = el("article", "schedule-event-card");
      item.innerHTML =
        "<div class=\"schedule-event-number\">" + String(index + 1).padStart(2, "0") + "</div>" +
        "<div class=\"schedule-event-date\"><small>" + d.year + "</small><strong>" + d.month + "/" + d.day + "</strong><span>（" + d.weekday + "）</span></div>" +
        "<dl>" +
          (session.title ? "<div><dt>イベント</dt><dd>" + session.title + "</dd></div><div><dt>内容</dt><dd>フルコートサッカー</dd></div>" : "") +
          "<div><dt>時間</dt><dd>" + session.startTime + "–" + session.endTime + "</dd></div>" +
          "<div><dt>会場</dt><dd>" + session.venue + "</dd></div>" +
          "<div><dt>参加費</dt><dd>" + session.fee + "</dd></div>" +
        "</dl>" +
        "<a href=\"https://lin.ee/b8IfUOO\" target=\"_blank\" rel=\"noreferrer\">この日程に参加する <span>↗</span></a>";
      root.appendChild(item);
    });
  }

  function addEventStructuredData() {
    if (!document.querySelector("[data-schedule-page]")) return;
    var upcoming = getUpcoming();
    var existing = document.querySelector("script[data-seriewa-event-data]");
    if (existing) existing.remove();
    if (upcoming.length === 0) return;

    var data = {
      "@context": "https://schema.org",
      "@graph": upcoming.map(function (session) {
        return {
          "@type": "SportsEvent",
          "name": session.title || "SERIE W 個人参加型フットサル",
          "startDate": session.date + "T" + session.startTime + ":00+09:00",
          "endDate": session.date + "T" + session.endTime + ":00+09:00",
          "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
          "eventStatus": "https://schema.org/EventScheduled",
          "description": session.description || "初心者・ひとり参加歓迎の個人参加型フットサルです。上手い・下手に関係なく気軽に参加できます。参加費は1名1,000円です。",
          "image": [
            "https://seriew.com/og.png"
          ],
          "location": session.address ? {
            "@type": "Place",
            "name": session.venue,
            "address": Object.assign({ "@type": "PostalAddress" }, session.address)
          } : {
            "@type": "Place",
            "name": session.venue
          },
          ...(!session.title ? { "offers": {
            "@type": "Offer",
            "url": "https://seriew.com/schedule/",
            "price": 1000,
            "priceCurrency": "JPY",
            "availability": "https://schema.org/InStock"
          } } : {}),
          "organizer": {
            "@type": "Organization",
            "@id": "https://seriew.com/#organization",
            "name": "SERIE W",
            "url": "https://seriew.com/"
          },
          "url": "https://seriew.com/schedule/"
        };
      })
    };
    var script = document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute("data-seriewa-event-data", "");
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  function renderChristmasCalendar() {
    if (!document.documentElement.classList.contains("christmas-2026")) return;
    var root = document.querySelector("#schedule .r-hero-board");
    if (!root) return;
    var events = sessions.filter(s=>/^2026-12-|^2027-01-/.test(s.date)).sort((a,b)=>a.date.localeCompare(b.date));
    document.body.insertAdjacentHTML("afterbegin", '<div class="festive-strip" aria-hidden="true">✦ &nbsp; MERRY CHRISTMAS &nbsp; · &nbsp; HAPPY FUTSAL &nbsp; ✦</div>');
    document.querySelector(".r-hero .r-eyebrow").insertAdjacentHTML("afterend", '<div class="season-label">✦ CHRISTMAS EDITION 2026 ✦</div>');
    root.classList.remove("schedule-board");
    root.classList.add("calendar");
    root.innerHTML = '<div class="month-switch" role="group" aria-label="開催月"><button data-month="0" aria-pressed="true">2026年 12月</button><button data-month="1" aria-pressed="false">2027年 1月</button></div><div id="calendar-grid" class="calendar-grid" aria-label="開催カレンダー"></div><p class="cal-hint">● 開催日をタップすると詳細を表示します</p><div id="event-detail" aria-live="polite"></div><div id="event-list"></div>';
const months=[[2026,11],[2027,0]], weekdays=['日','月','火','水','木','金','土'];
let month=0, selected=(events.find(e=>e.date>=getTodayInJapan() && e.date.startsWith('2026-12'))||events.find(e=>e.date.startsWith('2026-12'))||{}).date;
const grid=document.querySelector('#calendar-grid'), detail=document.querySelector('#event-detail'), list=document.querySelector('#event-list');
const dateLabel=e=>{const [y,m,d]=e.date.split('-').map(Number);return m+'/'+d+'（'+weekdays[new Date(y,m-1,d).getDay()]+'）'};
function choose(date){selected=date;render(); }
function render(){
 const [y,m]=months[month], prefix=y+'-'+String(m+1).padStart(2,'0'), current=events.filter(e=>e.date.startsWith(prefix));
 document.querySelectorAll('[data-month]').forEach((b,i)=>b.setAttribute('aria-pressed',i===month));
 grid.innerHTML=weekdays.map(d=>'<div class="weekday">'+d+'</div>').join('');
 for(let i=0;i<new Date(y,m,1).getDay();i++)grid.insertAdjacentHTML('beforeend','<div class="padding-day"></div>');
 for(let d=1;d<=new Date(y,m+1,0).getDate();d++){
  const date=prefix+'-'+String(d).padStart(2,'0'), e=current.find(e=>e.date===date);
  if(e){const b=document.createElement('button');b.className='day'+(e.title?' special':'');b.setAttribute('aria-label',dateLabel(e)+' '+(e.title||'個サル'));b.setAttribute('aria-pressed',date===selected);b.innerHTML=d+'<small aria-hidden="true">'+(e.title?'★':'●')+'</small>';b.onclick=()=>{choose(date);grid.querySelector('[aria-pressed=true]').focus()};grid.append(b)}
  else{const el=document.createElement('div');el.className='day';el.textContent=d;grid.append(el)}
 }
 const e=current.find(e=>e.date===selected)||current[0];
 detail.innerHTML=e?'<article class="event-detail '+(e.title?'special':'')+'"><span class="event-tag">'+(e.title?'YEAR-END SPECIAL · フルコートサッカー':'FUTSAL · 通常開催')+'</span><h3>'+ (e.title||'個人参加フットサル')+'</h3><p><strong>'+dateLabel(e)+' '+e.startTime+'–'+e.endTime+'</strong></p><p>会場：'+e.venue+'</p><p>参加費：'+e.fee+'</p><p>'+ (e.description||'初心者・ひとり参加歓迎。')+' 参加希望日とお名前をLINEでお知らせください。空き状況もLINEで確認できます。</p><a href="https://lin.ee/b8IfUOO" target="_blank" rel="noopener noreferrer">LINEで参加・空き状況を確認</a></article>':'<p>確認済みの日程はありません。</p>';
 list.innerHTML='';
 current.forEach(e=>{const b=document.createElement('button');b.className='event-row'+(e.title?' special':'');b.setAttribute('aria-pressed',e.date===selected);b.innerHTML='<strong>'+dateLabel(e)+'</strong><span>'+(e.title||'個サル')+'<br>'+e.startTime+'–'+e.endTime+'</span>';b.onclick=()=>{choose(e.date);list.querySelector('[aria-pressed=true]').focus()};list.append(b)});
}
document.querySelectorAll('[data-month]').forEach((b,i)=>b.onclick=()=>{month=i;selected=(events.find(e=>e.date.startsWith(i?'2027-01':'2026-12') && e.date>=getTodayInJapan())||events.find(e=>e.date.startsWith(i?'2027-01':'2026-12'))||{}).date;render()});
render();

  }

  function init() {
    document.querySelectorAll("[data-schedule-board]").forEach(renderScheduleBoard);
    document.querySelectorAll("[data-next-session-ticket]").forEach(renderNextSessionTicket);
    document.querySelectorAll("[data-schedule-list]").forEach(renderScheduleList);
    addEventStructuredData();
    renderChristmasCalendar();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
