const host = ["www", "gstatic", "com"].join(".");
const cdn = ["https:/", host, "firebasejs", "10.12.2"].join("/");
const { initializeApp } = await import(`${cdn}/firebase-app.js`);
const { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } = await import(`${cdn}/firebase-auth.js`);
const { getFirestore, collection, doc, setDoc, addDoc, onSnapshot, query, where } = await import(`${cdn}/firebase-firestore.js`);

const firebaseConfig = {
  apiKey: "AIzaSyAk83zWPKLYYnqJ3PrLlE_yedGcwiMTBFo",
  authDomain: ["califnco-water-app-a526b", "firebaseapp", "com"].join("."),
  projectId: "califnco-water-app-a526b",
  storageBucket: ["califnco-water-app-a526b", "firebasestorage", "app"].join("."),
  messagingSenderId: "186483809229",
  appId: "1:186483809229:web:2b975209f9225603940284"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const EMAILJS_SERVICE_ID = "service_jkn74kl";
const EMAILJS_TEMPLATE_ID = "template_5lieh6l";
const EMAILJS_PUBLIC_KEY = "Ykb96YHWkDSAebtYd";

if ("Notification" in window && Notification.permission === "default") {
  Notification.requestPermission();
}
function triggerPushAlert(title, body) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body });
  }
}
async function sendOrderEmail(params) {
  if (EMAILJS_PUBLIC_KEY.startsWith("PASTE_")) return;
  const eHost = ["api", "emailjs", "com"].join(".");
  const eUrl = ["https:/", eHost, "api", "v1.0", "email", "send"].join("/");
  await fetch(eUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      template_params: params
    })
  });
}


let authMode = "login";
let currentUser = null;
let userProfile = { role: "customer", isApproved: true, name: "Buyer" };
let allProducts = [];
let selectedCat = "All";
let cart = [];

document.getElementById("themeBtn").onclick = () => {
  document.body.classList.toggle("dark");
  document.getElementById("themeBtn").textContent = document.body.classList.contains("dark") ? "☀️ Light" : "🌙 Dark";
};

document.getElementById("modeLoginBtn").onclick = () => setAuthMode("login");
document.getElementById("modeSignupBtn").onclick = () => setAuthMode("signup");

function setAuthMode(mode) {
  authMode = mode;
  document.getElementById("modeLoginBtn").classList.toggle("active", mode === "login");
  document.getElementById("modeSignupBtn").classList.toggle("active", mode === "signup");
  document.getElementById("signupFields").classList.toggle("hidden", mode === "login");
  document.getElementById("authSubmitBtn").textContent = mode === "login" ? "Sign In" : "Create Account";
}

document.getElementById("authSubmitBtn").onclick = async () => {
  const email = document.getElementById("authEmail").value.trim();
  const pass = document.getElementById("authPass").value.trim();
  const errEl = document.getElementById("authError");
  errEl.textContent = "";

  try {
    if (authMode === "login") {
      await signInWithEmailAndPassword(auth, email, pass);
    } else {
      const name = document.getElementById("authName").value.trim() || email.split("@")[0];
      const role = document.getElementById("authRole").value;
      const phone = document.getElementById("authPhone").value.trim() || "9876543210";
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await setDoc(doc(db, "users", cred.user.uid), {
        uid: cred.user.uid,
        name,
        email,
        role,
        phone,
        isApproved: role === "customer",
        createdAt: new Date().toISOString()
      });
    }
  } catch (e) {
    errEl.textContent = e.message;
  }
};

document.getElementById("logoutBtn").onclick = () => signOut(auth);

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  document.getElementById("authScreen").classList.toggle("hidden", !!user);
  document.getElementById("appScreens").classList.toggle("hidden", !user);
  document.getElementById("bottomNav").classList.toggle("hidden", !user);
  document.getElementById("logoutBtn").classList.toggle("hidden", !user);

  if (!user) return;

  onSnapshot(doc(db, "users", user.uid), (snap) => {
    userProfile = snap.exists() ? snap.data() : { role: "customer", isApproved: true, name: user.email };
    const isApprovedDealer = userProfile.role === "dealer" && userProfile.isApproved;
    document.getElementById("userRoleLabel").textContent =
      `${userProfile.name || user.email} • ${isApprovedDealer ? "APPROVED DEALER" : userProfile.role.toUpperCase()}`;

    const banner = document.getElementById("dealerBanner");
    if (userProfile.role === "dealer" && !userProfile.isApproved) {
      banner.className = "banner banner-amber";
      banner.textContent = "⏳ Dealer Account Pending Admin Approval — Showing retail prices until approved.";
    } else if (isApprovedDealer) {
      banner.className = "banner banner-green";
      banner.textContent = "✅ Wholesale Dealer Approved — Discounted dealer pricing active!";
    } else {
      banner.className = "banner hidden";
    }
    if (typeof renderShop === "function") renderShop();
    if (typeof renderCart === "function") renderCart();
  });

  onSnapshot(query(collection(db, "orders"), where("userId", "==", user.uid)), (snap) => {
    const list = snap.docs.map(d => d.data()).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    const box = document.getElementById("myOrdersList");
    box.innerHTML = "";
    if (!list.length) {
      box.innerHTML = '<div class="card">No orders placed yet.</div>';
      return;
    }
    list.forEach(o => {
      const div = document.createElement("div");
      div.className = "card";
      div.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong style="font-family:monospace;color:var(--accent);">${o.orderId}</strong>
          <span class="pill">${o.status}</span>
        </div>
        <div style="font-size:13px;margin-bottom:4px;">${o.itemsSummary}</div>
        <div style="font-size:12px;color:var(--muted);">📍 ${o.address}</div>
        <div style="font-weight:800;color:#10b981;margin-top:6px;">Paid ₹${Number(o.totalAmount).toLocaleString("en-IN")} (Razorpay)</div>`;
      box.appendChild(div);
    });
  });

  onSnapshot(query(collection(db, "serviceRequests"), where("userId", "==", user.uid)), (snap) => {
    const list = snap.docs.map(d => d.data());
    const box = document.getElementById("myServicesList");
    box.innerHTML = "";
    if (!list.length) {
      box.innerHTML = '<div class="card">No technician bookings yet.</div>';
      return;
    }
    list.forEach(s => {
      const div = document.createElement("div");
      div.className = "card";
      div.innerHTML = `<strong>${s.issue}</strong><br><span style="font-size:12px;color:var(--muted);">Date: ${s.preferredDate} • Status: ${s.status}</span>`;
      box.appendChild(div);
    });
  });
});

onSnapshot(collection(db, "products"), (snap) => {
  allProducts = snap.docs.map(d => d.data()).sort((a, b) => (a.id || "").localeCompare(b.id || ""));
  renderShop();
document.getElementById("shopSearch").oninput = renderShop;
document.querySelectorAll("#catChips .chip").forEach(btn => {
  btn.onclick = () => {
    selectedCat = btn.dataset.cat;
    document.querySelectorAll("#catChips .chip").forEach(c => c.classList.remove("active"));
    btn.classList.add("active");
    renderShop();
  };
});

function getActivePrice(p) {
  return (userProfile.role === "dealer" && userProfile.isApproved) ? p.wholesalePrice : p.retailPrice;
}

function renderShop() {
  const q = document.getElementById("shopSearch").value.toLowerCase();
  const grid = document.getElementById("productGrid");
  grid.innerHTML = "";
  const isDealer = userProfile.role === "dealer" && userProfile.isApproved;

  allProducts
    .filter(p => (selectedCat === "All" || p.category === selectedCat) && p.name.toLowerCase().includes(q))
    .forEach(p => {
      const price = getActivePrice(p);
      const card = document.createElement("div");
      card.className = "prod-card";

      const img = document.createElement("img");
      img.className = "prod-img";
      img.src = p.imageUrl;
      img.onclick = () => {
        document.getElementById("zoomImg").src = p.imageUrl;
        document.getElementById("zoomTitle").textContent = p.name;
        document.getElementById("zoomDesc").textContent = p.description;
        document.getElementById("zoomModal").classList.add("open");
      };

      const body = document.createElement("div");
      body.className = "prod-body";
      body.innerHTML = `
        <div>
          <span class="pill">${p.category}</span>
          <div class="prod-title">${p.name}</div>
        </div>
        <div class="price-row">
          <span class="price">₹${Number(price).toLocaleString("en-IN")}</span>
          ${isDealer ? `<span class="strike">₹${Number(p.retailPrice).toLocaleString("en-IN")}</span>` : ""}
        </div>`;

      const addBtn = document.createElement("button");
      addBtn.className = "btn";
      addBtn.style.marginTop = "8px";
      addBtn.style.padding = "8px";
      addBtn.textContent = isDealer ? "+ Add Bulk (x5)" : "+ Add to Cart";
      addBtn.onclick = () => {
        const qty = isDealer ? 5 : 1;
        const found = cart.find(c => c.id === p.id);
        if (found) found.qty += qty;
        else cart.push({ ...p, qty });
        document.getElementById("cartCount").textContent = cart.reduce((s, i) => s + i.qty, 0);
      };

      body.appendChild(addBtn);
      card.appendChild(img);
      card.appendChild(body);
      grid.appendChild(card);
    });
}

function renderCart() {
  const list = document.getElementById("cartList");
  const checkout = document.getElementById("checkoutBox");
  list.innerHTML = "";
  if (!cart.length) {
    list.innerHTML = '<div class="card">Your cart is empty. Add items from the Shop tab!</div>';
    checkout.classList.add("hidden");
    return;
  }
  checkout.classList.remove("hidden");
  let total = 0;
  cart.forEach((item, idx) => {
    const unit = getActivePrice(item);
    total += unit * item.qty;
    const row = document.createElement("div");
    row.className = "card";
    row.style.cssText = "display:flex;justify-content:space-between;align-items:center;";
    row.innerHTML = `<div><strong>${item.name}</strong><br><span style="font-size:13px;color:#10b981;">₹${unit.toLocaleString("en-IN")} × ${item.qty}</span></div>`;
    const rem = document.createElement("button");
    rem.className = "icon-btn";
    rem.textContent = "Remove";
    rem.onclick = () => {
      cart.splice(idx, 1);
      document.getElementById("cartCount").textContent = cart.reduce((s, i) => s + i.qty, 0);
      renderCart();
    };
    row.appendChild(rem);
    list.appendChild(row);
  });
  document.getElementById("cartTotal").textContent = "₹" + total.toLocaleString("en-IN");
  document.getElementById("rzpAmount").textContent = "₹" + total.toLocaleString("en-IN");
}

let map = null, marker = null;
async function initMap(lat = 13.0213, lng = 80.2231) {
  const box = document.getElementById("leafletMap");
  if (!box) return;
  if (!window.L) {
    const lHost = ["unpkg", "com"].join(".");
    const lBase = ["https:/", lHost, "leaflet@1.9.4", "dist"].join("/");
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `${lBase}/leaflet.css`;
    document.head.appendChild(link);
    await new Promise((res) => {
      const s = document.createElement("script");
      s.src = `${lBase}/leaflet.js`;
      s.onload = res;
      document.head.appendChild(s);
    });
  }
  if (!map) {
    map = window.L.map("leafletMap").setView([lat, lng], 14);
    const tileHost = ["tile", "openstreetmap", "org"].join(".");
    window.L.tileLayer(`https://{s}.${tileHost}/{z}/{x}/{y}.png`, { attribution: "© OpenStreetMap" }).addTo(map);
    marker = window.L.marker([lat, lng]).addTo(map);
    map.on("click", (e) => {
      marker.setLatLng(e.latlng);
      document.getElementById("deliveryAddress").value = `Pinned Location (${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}), Chennai`;
    });
  } else {
    map.setView([lat, lng], 14);
    marker.setLatLng([lat, lng]);
  }
  setTimeout(() => map.invalidateSize(), 200);
}

document.querySelectorAll("[data-loc]").forEach(btn => {
  btn.onclick = () => {
    const [lat, lng, addr] = btn.dataset.loc.split(",");
    document.getElementById("deliveryAddress").value = addr;
    initMap(Number(lat), Number(lng));
  };
});

document.getElementById("closeZoomBtn").onclick = () => document.getElementById("zoomModal").classList.remove("open");
document.getElementById("openRzpBtn").onclick = () => document.getElementById("rzpModal").classList.add("open");
document.getElementById("cancelRzpBtn").onclick = () => document.getElementById("rzpModal").classList.remove("open");

document.getElementById("payNowBtn").onclick = async () => {
  const btn = document.getElementById("payNowBtn");
  btn.textContent = "Processing...";
  const totalAmount = cart.reduce((s, i) => s + getActivePrice(i) * i.qty, 0);
  const orderId = "ORD-" + Math.floor(100000 + Math.random() * 900000);
  const itemsSummary = cart.map(i => `${i.name} (x${i.qty})`).join(", ");

  await addDoc(collection(db, "orders"), {
    orderId,
    userId: currentUser.uid,
    userEmail: currentUser.email,
    buyerName: userProfile.name || currentUser.email,
    role: userProfile.role || "customer",
    items: cart.map(i => ({ id: i.id, name: i.name, qty: i.qty, price: getActivePrice(i) })),
    itemsSummary,
    totalAmount,
    address: document.getElementById("deliveryAddress").value,
    status: "Pending",
    createdAt: new Date().toISOString()
  });
  triggerPushAlert("Order Confirmed!", `${orderId} • ₹${totalAmount.toLocaleString("en-IN")} paid via Razorpay`);
sendOrderEmail({
  to_email: currentUser.email,
  buyer_name: userProfile.name || currentUser.email,
  order_id: orderId,
  items: itemsSummary,
  total: totalAmount,
  address: document.getElementById("deliveryAddress").value
}).catch(() => {});


  cart = [];
  document.getElementById("cartCount").textContent = "0";
  btn.textContent = "Pay Now (Simulate Success)";
  document.getElementById("rzpModal").classList.remove("open");
  switchView("orders");
};

document.getElementById("bookSrvBtn").onclick = async () => {
  const issue = document.getElementById("srvIssue").value;
  const preferredDate = document.getElementById("srvDate").value || new Date().toISOString().slice(0, 10);
  await addDoc(collection(db, "serviceRequests"), {
    userId: currentUser.uid,
    userEmail: currentUser.email,
    customerName: userProfile.name || currentUser.email,
    issue,
    preferredDate,
    status: "Open",
    createdAt: new Date().toISOString()
  });
  document.getElementById("srvMsg").textContent = "✅ Technician visit booked & sent to Admin!";
};

function switchView(view) {
  ["shop", "cart", "orders", "service"].forEach(v => document.getElementById("view-" + v).classList.add("hidden"));
  document.getElementById("view-" + view).classList.remove("hidden");
  document.querySelectorAll(".nav-item").forEach(n => n.classList.toggle("active", n.dataset.view === view));
  if (view === "cart") { renderCart(); initMap(); }
}

document.querySelectorAll(".nav-item").forEach(btn => {
  btn.onclick = () => switchView(btn.dataset.view);
});

    
});
