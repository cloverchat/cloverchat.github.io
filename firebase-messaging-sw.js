/* خدمة الإشعارات: بتشتغل والبريد مقفول، وبتعرض الإشعار وتفتح المحادثة اللي جواه */
importScripts("https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js");
importScripts("https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js");
firebase.initializeApp({
  apiKey:"AIzaSyCMkymWe_AEfY9X09UC-jnCN85zfCLU2h0",
  authDomain:"alamchat1.firebaseapp.com",
  databaseURL:"https://alamchat1-default-rtdb.firebaseio.com",
  projectId:"alamchat1",
  messagingSenderId:"165465387126",
  appId:"1:165465387126:web:74f4e993aad07bae8f2f57"
});
const LOGO="https://cloverchat.github.io/assets/images/cloverchat.webp";
firebase.messaging().onBackgroundMessage(payload=>{
  const n=(payload&&payload.notification)||{};
  const d=(payload&&payload.data)||{};
  self.registration.showNotification(n.title||"رسالة جديدة",{
    body:n.body||"",
    icon:LOGO,
    badge:LOGO,
    tag:d.chatId||"cloverchat",
    data:{chatId:d.chatId||"",peer:d.peer||""}
  });
});
self.addEventListener("notificationclick",e=>{
  e.notification.close();
  const data=e.notification.data||{};
  const chatId=data.chatId||"";
  const target="./"+(chatId?("#chat/"+encodeURIComponent(chatId)):"");
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
    for(const client of list){
      if(client.url.indexOf(location.origin)===0){
        client.postMessage({type:"open-chat",chatId:chatId});
        return client.focus();
      }
    }
    return self.clients.openWindow(target);
  }));
});
