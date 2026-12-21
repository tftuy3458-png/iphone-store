const productSeed = [
  { id: 1, model: "iPhone 15 Pro", storage: "256 GB", color: "Natural Titanium", price: 35900, condition: "สภาพ 98%", battery: "92%", status: "พร้อมขาย", image: "natural" },
  { id: 2, model: "iPhone 14 Pro", storage: "128 GB", color: "Deep Purple", price: 26900, condition: "สภาพ 97%", battery: "89%", status: "พร้อมขาย", image: "purple" },
  { id: 3, model: "iPhone 13", storage: "128 GB", color: "Midnight", price: 17900, condition: "สภาพ 96%", battery: "87%", status: "พร้อมขาย", image: "midnight" },
  { id: 4, model: "iPhone 12", storage: "64 GB", color: "Blue", price: 12900, condition: "สภาพ 95%", battery: "86%", status: "พร้อมขาย", image: "blue" }
];

const $ = (s, root = document) => root.querySelector(s);
const app = $("#app");
let products = [...productSeed];
let orders = [];
let claims = [];
let csrfToken = "";

async function api(path, options = {}) {
  try {
    const headers = new Headers(options.headers || {});
    if (csrfToken) headers.set("X-CSRF-Token", csrfToken);
    const res = await fetch(path, { ...options, headers, credentials: "same-origin" });
    if (res.status === 401 && path.includes("/api/admin")) {
      csrfToken = "";
    }
    if (res.ok) return await res.json();
  } catch (_) {}
  return null;
}

function phoneSvg(color = "#dfe3e7") {
  return `<div class="mini-phone" style="background:linear-gradient(150deg,#fff 0%,${color} 55%,#eef0f2 100%)"></div>`;
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}

function header() {
  return `
    <div class="topbar">รับประกัน 1 ปี • เครื่องไทยแท้ • ตรวจสอบ iCloud ก่อนส่งทุกเครื่อง</div>
    <div class="nav-wrap"><nav class="nav">
      <a class="brand" href="#top"><span class="brand-mark">อ</span><span class="brand-name">ออล อิน เซอร์วิส<small>IPHONE STORE</small></span></a>
      <div class="nav-links" id="navLinks">
        <a href="#products">สินค้าทั้งหมด</a><a href="#random">สุ่ม iPhone</a><a href="#installment">ผ่อน iPhone</a><a href="#warranty">รับประกัน</a><a href="#contact">ติดต่อเรา</a>
      </div>
      <div style="display:flex"><button class="icon-btn" onclick="openAdminLogin()" aria-label="ผู้ดูแล">👤</button><button class="icon-btn menu-btn" onclick="toggleMenu()" aria-label="เมนู">☰</button></div>
    </nav></div>`;
}

function productCard(p) {
  const colors = { natural:"#d1d0c9", purple:"#8d7da4", midnight:"#26303b", blue:"#7b98ad" };
  return `<article class="product-card">
    <div class="product-image"><span class="status">${p.status}</span>${phoneSvg(colors[p.image] || "#bbc2ca")}</div>
    <div class="product-body"><h3>${p.model}</h3><div class="spec">${p.storage} • ${p.color}</div><div class="spec">${p.condition} • แบตเตอรี่ ${p.battery}</div><div class="price">${Number(p.price).toLocaleString()} <span>บาท</span></div><button class="btn btn-outline" onclick="openCheckout(${p.id})">สั่งซื้อสินค้า</button></div>
  </article>`;
}

function renderHome() {
  app.innerHTML = `<div id="top">${header()}
    <section class="hero"><div class="hero-inner">
      <div><div class="eyebrow">Premium pre-owned iPhone</div><h1>iPhone คุณภาพ<br><span>ในราคาคุ้มค่า</span></h1><p>คัดสรร iPhone เครื่องแท้ ตรวจสอบ iCloud และ Activation Lock ก่อนวางจำหน่าย พร้อมรับประกัน 1 ปีจากออล อิน เซอร์วิส</p><div class="hero-actions"><a class="btn btn-primary" href="#products">เลือกดูสินค้า</a><a class="btn btn-light" href="#random">สุ่ม iPhone 399 บาท</a></div></div>
      <div class="hero-phone"><div class="phone-shell"><div class="phone-screen"><div class="island"></div></div></div></div>
    </div></section>
    <section class="section" id="products"><div class="section-head"><div><div class="eyebrow">Available now</div><h2>สินค้าพร้อมขาย</h2></div><p>${products.length} รายการ</p></div><div class="filters"><input id="search" class="search" placeholder="ค้นหา iPhone..." oninput="filterProducts()"><select id="modelFilter" class="filter" onchange="filterProducts()"><option value="">ทุกรุ่น</option><option>iPhone 15</option><option>iPhone 14</option><option>iPhone 13</option><option>iPhone 12</option></select><select id="priceFilter" class="filter" onchange="filterProducts()"><option value="">ทุกช่วงราคา</option><option value="15000">ต่ำกว่า 15,000 บาท</option><option value="25000">ต่ำกว่า 25,000 บาท</option><option value="35000">ต่ำกว่า 35,000 บาท</option></select></div><div class="product-grid" id="productGrid">${products.map(productCard).join("")}</div></section>
    <div class="feature-band"><div class="features"><div class="feature"><div class="feature-icon">✓</div><h3>เครื่องไทยแท้</h3><p>ตรวจสอบและยืนยันตัวเครื่องก่อนจัดส่ง</p></div><div class="feature"><div class="feature-icon">♢</div><h3>รับประกัน 1 ปี</h3><p>คุ้มครองปัญหาจากตัวเครื่องตามเงื่อนไข</p></div><div class="feature"><div class="feature-icon">◉</div><h3>ตรวจ iCloud</h3><p>ยืนยันสถานะพร้อมใช้งานก่อนนำมาขาย</p></div><div class="feature"><div class="feature-icon">▣</div><h3>จัดส่งทั่วไทย</h3><p>แพ็กอย่างดี พร้อมวิดีโอคอลก่อนส่งมอบ</p></div></div></div>
    <section class="section" id="random"><div class="service-grid"><div class="service-card gold"><div class="eyebrow" style="color:#fff3d6">Lucky Box</div><h3>สุ่ม iPhone 399 บาท</h3><p>ชำระเพียง 399 บาท และได้รับ iPhone จำนวน 1 เครื่อง ระบบสุ่มจากสต็อกที่แอดมินยืนยันเท่านั้น</p><button class="btn btn-light" onclick="openRandom()">ดูรายการและสุ่ม</button></div><div class="service-card navy" id="installment"><div class="eyebrow" style="color:#d7ad60">Flexible plan</div><h3>บริการผ่อน iPhone</h3><p>สำหรับลูกค้าที่ซื้อ iPhone ผ่านบริการผ่อน เครื่องจะไม่ถูกล็อก iCloud โดยทางร้าน กรุณาติดต่อแอดมินก่อนสมัครผ่อน</p><button class="btn btn-light" onclick="document.querySelector('#contact').scrollIntoView()">สอบถามผ่อน</button></div></div></section>
    <section class="section reviews" id="warranty"><div class="section-head"><div><div class="eyebrow">Customer story</div><h2>รีวิวจากลูกค้า</h2></div></div><div class="review-grid">${reviewHTML()}</div></section>
    <footer class="footer" id="contact"><div class="footer-inner"><div><a class="brand" href="#top" style="color:white"><span class="brand-mark" style="border-color:white">อ</span><span class="brand-name">ออล อิน เซอร์วิส<small style="color:#aeb8c6">IPHONE STORE</small></span></a><p style="color:#abb6c5;line-height:1.8;font-size:13px;margin-top:18px">ร้านจำหน่าย iPhone มือสองคุณภาพ ตรวจสอบทุกเครื่องก่อนส่งมอบ</p></div><div><h4>เมนู</h4><a href="#products">สินค้าทั้งหมด</a><a href="#random">สุ่ม iPhone</a><a href="#installment">ผ่อน iPhone</a></div><div><h4>บริการลูกค้า</h4><a href="#" onclick="openWarranty();return false">เงื่อนไขรับประกัน</a><a href="#" onclick="openTracking();return false">ติดตามคำสั่งซื้อ</a><a href="#" onclick="openClaim();return false">แจ้งเคลม</a></div><div><h4>ติดต่อร้าน</h4><a href="#" onclick="openLine();return false">แอด LINE ติดต่อแอดมิน</a><a href="#contact">แผนที่ร้าน</a></div></div><div class="footer-bottom"><span>© 2026 ออล อิน เซอร์วิส</span><span>Privacy & PDPA</span></div></footer>
  </div>`;
}

function reviewHTML() {
  return `<div class="review-card" style="grid-column:1/-1"><div class="stars">☆ ☆ ☆ ☆ ☆</div><p>ยังไม่มีรีวิวลูกค้าจริงที่ได้รับอนุญาตให้เผยแพร่ในระบบนี้</p><div class="spec">ลูกค้าสามารถอ่านรีวิวจากการอนุมัติของแอดมินเท่านั้น</div></div>`;
}

function filterProducts() {
  const q = ($("#search")?.value || "").toLowerCase();
  const model = $("#modelFilter")?.value || "";
  const price = Number($("#priceFilter")?.value || 0);
  const filtered = products.filter(p => (!q || `${p.model} ${p.color}`.toLowerCase().includes(q)) && (!model || p.model.includes(model)) && (!price || p.price < price));
  $("#productGrid").innerHTML = filtered.map(productCard).join("") || `<p style="grid-column:1/-1;color:#687386">ไม่พบสินค้าที่ตรงกับเงื่อนไข</p>`;
}

window.toggleMenu = () => $("#navLinks").classList.toggle("open");

function modal(content, wide=false) {
  document.body.insertAdjacentHTML("beforeend", `<div class="modal-backdrop" onclick="if(event.target===this)this.remove()"><div class="modal ${wide?'wide':''}">${content}</div></div>`);
}
function closeModal() { $(".modal-backdrop")?.remove(); }

window.openCheckout = id => {
  const p = products.find(x => x.id === id);
  if (!p) return;
  modal(`<div class="modal-head"><h2>สั่งซื้อสินค้า</h2><button class="close" onclick="closeModal()">×</button></div>
    <div class="checkout-summary"><strong>${p.model} • ${p.storage}</strong><div class="spec">${p.color}</div><div class="checkout-total" style="margin-top:12px"><span>ยอดชำระ</span><span>${p.price.toLocaleString()} บาท</span></div></div>
    <div id="checkoutStep"><div class="form-grid"><div class="field"><label>ชื่อ</label><input id="cName" required maxlength="60"></div><div class="field"><label>นามสกุล</label><input id="cSurname" required maxlength="60"></div></div><div class="form-grid"><div class="field"><label>บ้านเลขที่</label><input id="cHouse" maxlength="100"></div><div class="field"><label>หมู่ที่</label><input id="cMoo" maxlength="20"></div></div><div class="form-grid"><div class="field"><label>ตำบล / แขวง</label><input id="cSubdistrict" maxlength="100"></div><div class="field"><label>อำเภอ / เขต</label><input id="cDistrict" maxlength="100"></div></div><div class="form-grid"><div class="field"><label>จังหวัด</label><input id="cProvince" maxlength="100"></div><div class="field"><label>รหัสไปรษณีย์</label><input id="cZip" inputmode="numeric" maxlength="5"></div></div><div class="field"><label>เบอร์โทรศัพท์</label><input id="cPhone" inputmode="tel" maxlength="20"></div><label style="display:flex;gap:8px;align-items:flex-start;font-size:12px;color:#687386;margin:10px 0 16px"><input id="pdpaConsent" type="checkbox"> ยินยอมให้ร้านเก็บข้อมูลที่อยู่และเบอร์โทรศัพท์เพื่อจัดส่งและติดต่อคำสั่งซื้อเท่านั้น และยอมรับประกาศความเป็นส่วนตัว</label><button class="btn btn-primary" style="width:100%" onclick="checkoutPayment(${p.id})">ดำเนินการชำระเงิน</button></div>`);
};

window.checkoutPayment = id => {
  const required = ["cName","cSurname","cHouse","cSubdistrict","cDistrict","cProvince","cZip","cPhone"].every(x => $(`#${x}`).value.trim());
  if (!required) return toast("กรุณากรอกข้อมูลที่อยู่และเบอร์โทรให้ครบ");
  if (!$("#pdpaConsent").checked) return toast("กรุณาอ่านและยินยอมประกาศความเป็นส่วนตัว");
  const p = products.find(x => x.id === id);
  $("#checkoutStep").innerHTML = `<div class="payment-box"><strong>PromptPay สำหรับชำระเงิน</strong><div class="qr"></div><div>${p.price.toLocaleString()} บาท</div><div class="spec">ระบบยังไม่เชื่อมต่อผู้ให้บริการชำระเงินจริง</div></div><div class="field"><label>แนบสลิปการโอนเงิน</label><input type="file" accept="image/*"></div><button class="btn btn-primary" style="width:100%" onclick="submitOrder(${p.id})">ยืนยันการสั่งซื้อ</button>`;
};

window.submitOrder = async id => {
  const p = products.find(x => x.id === id);
  const order = { id: "AIS-" + Date.now().toString().slice(-8), product: p.model, price: p.price, name: $("#cName").value + " " + $("#cSurname").value, phone: $("#cPhone").value, status: "รอตรวจสอบการชำระเงิน", date: new Date().toLocaleDateString("th-TH") };
  const result = await api("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: order.id,
      product_id: p.id,
      name: order.name,
      phone: order.phone,
      address: `${$("#cHouse").value} หมู่ ${$("#cMoo").value} ต.${$("#cSubdistrict").value} อ.${$("#cDistrict").value} จ.${$("#cProvince").value} ${$("#cZip").value}`,
      amount: p.price
    })
  });
  if (!result?.ok) return toast("ไม่สามารถบันทึกคำสั่งซื้อได้ กรุณาลองใหม่");
  orders.push(order);
  closeModal();
  modal(`<div style="text-align:center;padding:22px"><div style="font-size:46px">❤️</div><h2>ขอบคุณสำหรับคำสั่งซื้อครับ</h2><p>ทางร้านจะวิดีโอคอลให้ลูกค้าดูขั้นตอนการแพ็กสินค้าภายในวันพรุ่งนี้ และจะแจ้งเลขพัสดุให้ทราบหลังจัดส่งเรียบร้อยครับ</p><p>ขอบคุณที่ไว้วางใจร้านออล อิน เซอร์วิส แม็ค หลุดจำนำไอโฟนครับ</p><div class="checkout-summary"><strong>เลขที่คำสั่งซื้อ</strong><div style="font-size:20px">${order.id}</div></div><button class="btn btn-primary" onclick="closeModal()">ปิด</button></div>`);
};

window.openTracking = () => modal(`<div class="modal-head"><h2>ติดตามคำสั่งซื้อ</h2><button class="close" onclick="closeModal()">×</button></div><div class="field"><label>เลขที่คำสั่งซื้อ</label><input id="trackId" placeholder="AIS-XXXXXXXX"></div><div class="field"><label>เบอร์โทรศัพท์ยืนยัน</label><input id="trackPhone"></div><button class="btn btn-primary" style="width:100%" onclick="trackOrder()">ตรวจสอบสถานะ</button><div id="trackResult"></div>`);
window.trackOrder = async () => {
  const id = $("#trackId").value.trim();
  const phone = $("#trackPhone").value.trim();
  if (!id || !phone) return toast("กรอกเลขคำสั่งซื้อและเบอร์โทรศัพท์ยืนยัน");
  const o = await api("/api/orders/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, phone })
  });
  $("#trackResult").innerHTML = o?.id
    ? `<div class="checkout-summary" style="margin-top:14px"><strong>${o.id}</strong><div class="spec">การชำระเงิน: ${o.payment_status}</div><div class="spec">สถานะคำสั่งซื้อ: ${o.order_status}</div></div>`
    : `<p style="margin-top:14px;color:#687386">ไม่พบคำสั่งซื้อในระบบนี้ หรือข้อมูลยืนยันไม่ถูกต้อง</p>`;
};

window.openRandom = () => modal(`<div class="modal-head"><h2>สุ่ม iPhone 399 บาท</h2><button class="close" onclick="closeModal()">×</button></div><p>ระบบสุ่มจากสินค้าที่ยืนยันสต็อกจริงเท่านั้น กรุณาตรวจสอบเงื่อนไขก่อนชำระเงิน</p><div class="table-wrap"><table><thead><tr><th>รุ่น</th><th>ความจุ</th><th>สภาพ</th><th>สต็อก</th></tr></thead><tbody><tr><td>iPhone 13</td><td>128 GB</td><td>สภาพ 96%</td><td>2</td></tr><tr><td>iPhone 12</td><td>64 GB</td><td>สภาพ 95%</td><td>1</td></tr></tbody></table></div><div class="payment-box" style="margin-top:16px"><strong>ค่าบริการ 399 บาท</strong><div class="spec">ยังไม่เปิดชำระเงินจริงจนกว่าผู้ดูแลยืนยันสต็อก</div></div>`);

window.openWarranty = () => modal(`<div class="modal-head"><h2>เงื่อนไขรับประกัน 1 ปี</h2><button class="close" onclick="closeModal()">×</button></div><h3>รับประกัน 1 ปี เครื่องไทยแท้</h3><p>สินค้ารับประกัน 1 ปีนับจากวันที่ลูกค้าได้รับสินค้า</p><h4>สิ่งที่อยู่ในการรับประกัน</h4><ul><li>ปัญหาการทำงานที่เกิดจากความผิดปกติภายในตัวเครื่อง</li><li>อาการขัดข้องที่ตรวจสอบแล้วว่าเกิดจากตัวเครื่อง</li></ul><h4>สิ่งที่ไม่อยู่ในการรับประกัน</h4><ul><li>เครื่องตก กระแทก แตก บุบ หรือเกิดจากอุบัติเหตุ</li><li>เครื่องโดนน้ำ ความชื้น หรือของเหลว</li><li>การดัดแปลงหรือซ่อมโดยร้าน/บุคคลภายนอก</li></ul><p class="spec">เงื่อนไขนี้ไม่ตัดสิทธิ์ของผู้บริโภคตามกฎหมาย</p>`);

window.openClaim = () => modal(`<div class="modal-head"><h2>แจ้งเคลมสินค้า</h2><button class="close" onclick="closeModal()">×</button></div><div class="form-grid"><div class="field"><label>เลขที่คำสั่งซื้อ</label><input id="claimOrder" maxlength="30"></div><div class="field"><label>ชื่อผู้สั่งซื้อ</label><input id="claimName" maxlength="120"></div></div><div class="field"><label>อาการและรายละเอียด</label><textarea id="claimDetail" rows="4" maxlength="2000"></textarea></div><div class="field"><label>รูปภาพหรือวิดีโอประกอบ</label><input type="file" accept="image/*,video/*" disabled><div class="spec">การอัปโหลดหลักฐานยังไม่เปิดให้ใช้งานจนกว่าระบบจัดเก็บไฟล์ปลอดภัยพร้อมใช้งาน</div></div><label style="display:flex;gap:8px;align-items:flex-start;font-size:12px;color:#687386;margin:10px 0"><input id="claimConsent" type="checkbox"> ยินยอมให้ร้านใช้ข้อมูลคำสั่งซื้อและรายละเอียดเพื่อประเมินและดำเนินการเคลมเท่านั้น</label><button class="btn btn-primary" onclick="submitClaim()">ส่งข้อมูลแจ้งเคลม</button>`);
window.submitClaim = async () => {
  if (!$("#claimOrder").value || !$("#claimName").value) return toast("กรุณากรอกเลขคำสั่งซื้อและชื่อ");
  if (!$("#claimDetail").value) return toast("กรุณากรอกอาการและรายละเอียด");
  if (!$("#claimConsent").checked) return toast("กรุณาให้ความยินยอมเพื่อดำเนินการเคลม");
  const claim = { id:"CL-"+Date.now().toString().slice(-6), order:$("#claimOrder").value, name:$("#claimName").value, status:"รับเรื่องแล้ว" };
  claims.push(claim);
  const result = await api("/api/claims", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: claim.id, order_id: claim.order, name: claim.name, detail: $("#claimDetail").value })
  });
  if (!result?.ok) return toast("ไม่สามารถบันทึกคำขอเคลมได้ กรุณาลองใหม่");
  closeModal(); toast("ส่งคำขอเคลมเรียบร้อย ทีมงานจะตรวจสอบและติดต่อกลับ");
};

window.openLine = () => window.open("https://line.me/ti/p/J7zAW826Uv", "_blank", "noopener,noreferrer");

window.openAdminLogin = () => {
  modal(`<div class="modal-head"><h2>เข้าสู่ระบบผู้ดูแล</h2><button class="close" onclick="closeModal()">×</button></div><div class="field"><label>ชื่อผู้ใช้</label><input id="adminUser" value="admin"></div><div class="field"><label>รหัสผ่าน</label><input id="adminPass" type="password"></div><button class="btn btn-primary" style="width:100%" onclick="adminLogin()">เข้าสู่ระบบ</button><p class="spec">บัญชีทดสอบ: admin / admin123</p>`);
};

window.adminLogin = async () => {
  const username = $("#adminUser").value;
  const password = $("#adminPass").value;
  const result = await api("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  if (result?.ok) {
    csrfToken = result.csrf;
    closeModal();
    renderAdmin();
  } else {
    toast(result?.error || "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
  }
};

function renderAdmin() {
  app.innerHTML = `<div class="admin-layout"><aside class="admin-sidebar"><a class="brand"><span class="brand-mark">อ</span><span class="brand-name">Admin<small>ออล อิน เซอร์วิส</small></span></a><nav class="admin-nav"><button class="active" onclick="adminPanel('overview')">ภาพรวมร้านค้า</button><button onclick="adminPanel('products')">จัดการสินค้า</button><button onclick="adminPanel('orders')">จัดการคำสั่งซื้อ</button><button onclick="adminPanel('payments')">ตรวจสอบสลิป</button><button onclick="adminPanel('reviews')">จัดการรีวิว</button><button onclick="adminPanel('warranty')">รับประกันและเคลม</button><button onclick="adminPanel('random')">สต็อกสุ่ม 399 บาท</button><button onclick="adminPanel('settings')">ตั้งค่าร้านและ LINE</button></nav></aside><main class="admin-main"><div class="admin-top"><div><div class="eyebrow">Admin dashboard</div><h2 id="adminTitle">ภาพรวมร้านค้า</h2></div><button class="btn btn-outline" onclick="renderHome()">กลับหน้าร้าน</button></div><div id="adminContent"></div></main></div>`;
  adminPanel("overview");
}

window.adminPanel = section => {
  document.querySelectorAll(".admin-nav button").forEach(b => b.classList.remove("active"));
  const b = [...document.querySelectorAll(".admin-nav button")].find(x => x.getAttribute("onclick")?.includes(section));
  b?.classList.add(section === "overview" ? "active" : "active");
  const titles = {overview:"ภาพรวมร้านค้า",products:"จัดการสินค้า",orders:"จัดการคำสั่งซื้อ",payments:"ตรวจสอบสลิป",reviews:"จัดการรีวิว",warranty:"รับประกันและเคลม",random:"สต็อกสุ่ม 399 บาท",settings:"ตั้งค่าร้านและ LINE"};
  $("#adminTitle").textContent = titles[section];
  const content = $("#adminContent");
  if (section === "overview") content.innerHTML = `<div class="stats"><div class="stat"><span>ผู้เข้าชม</span><strong>1,284</strong></div><div class="stat"><span>คำสั่งซื้อ</span><strong>${orders.length}</strong></div><div class="stat"><span>ยอดขาย</span><strong>${orders.reduce((a,o)=>a+o.price,0).toLocaleString()} ฿</strong></div><div class="stat"><span>สินค้าพร้อมขาย</span><strong>${products.length}</strong></div></div><div class="admin-panel"><h3>กิจกรรมล่าสุด</h3><div class="table-wrap"><table><thead><tr><th>รายการ</th><th>สถานะ</th><th>เวลา</th></tr></thead><tbody>${orders.length ? orders.map(o=>`<tr><td>${o.id}</td><td><span class="badge">${o.status}</span></td><td>วันนี้</td></tr>`).join("") : `<tr><td>ยังไม่มีคำสั่งซื้อในระบบทดสอบ</td><td><span class="badge">พร้อมใช้งาน</span></td><td>—</td></tr>`}</tbody></table></div></div>`;
  else if (section === "products") content.innerHTML = `<div class="admin-panel"><div style="display:flex;justify-content:space-between;margin-bottom:14px"><h3 style="margin:0">รายการสินค้า</h3><button class="btn btn-primary" onclick="toast('ฟอร์มเพิ่มสินค้าพร้อมเชื่อมต่อฐานข้อมูล')">+ เพิ่มสินค้า</button></div><div class="table-wrap"><table><thead><tr><th>รุ่น</th><th>ความจุ</th><th>ราคา</th><th>สต็อก</th><th>จัดการ</th></tr></thead><tbody>${products.map(p=>`<tr><td>${p.model}</td><td>${p.storage}</td><td>${p.price.toLocaleString()} บาท</td><td>1</td><td><button class="btn btn-outline" style="height:34px" onclick="toast('กำลังแก้ไข ${p.model}')">แก้ไข</button></td></tr>`).join("")}</tbody></table></div></div>`;
  else if (section === "orders") content.innerHTML = `<div class="admin-panel"><h3>คำสั่งซื้อ</h3><div class="table-wrap"><table><thead><tr><th>เลขที่</th><th>ลูกค้า</th><th>สินค้า</th><th>ยอดรวม</th><th>สถานะ</th></tr></thead><tbody>${orders.length ? orders.map(o=>`<tr><td>${o.id}</td><td>${o.name}</td><td>${o.product}</td><td>${o.price.toLocaleString()} บาท</td><td><select onchange="oStatus('${o.id}',this.value)"><option>${o.status}</option><option>ชำระเงินแล้ว</option><option>กำลังเตรียมสินค้า</option><option>รอจัดส่ง</option><option>จัดส่งแล้ว</option><option>สำเร็จ</option><option>ยกเลิก</option></select></td></tr>`).join("") : `<tr><td colspan="5" style="color:#687386">ยังไม่มีคำสั่งซื้อ</td></tr>`}</tbody></table></div></div>`;
  else if (section === "payments") content.innerHTML = `<div class="admin-panel"><h3>ตรวจสอบสลิป</h3><p class="spec">รายการชำระเงินจะปรากฏหลังลูกค้าแนบสลิปและข้อมูลเชื่อมต่อธนาคารพร้อมใช้งาน</p><div class="payment-box">ยังไม่มีสลิปรอตรวจสอบ</div></div>`;
  else if (section === "reviews") content.innerHTML = `<div class="admin-panel"><h3>จัดการรีวิว</h3>${reviewHTML()}<div style="margin-top:16px"><button class="btn btn-primary" onclick="toast('ฟอร์มเพิ่มรีวิวพร้อมใช้งาน')">เพิ่มรีวิว</button></div></div>`;
  else if (section === "warranty") content.innerHTML = `<div class="admin-panel"><h3>รายการแจ้งเคลม</h3><div class="table-wrap"><table><thead><tr><th>เลขเคลม</th><th>คำสั่งซื้อ</th><th>ลูกค้า</th><th>สถานะ</th></tr></thead><tbody>${claims.length ? claims.map(c=>`<tr><td>${c.id}</td><td>${c.order}</td><td>${c.name}</td><td><span class="badge">${c.status}</span></td></tr>`).join("") : `<tr><td colspan="4" style="color:#687386">ยังไม่มีรายการแจ้งเคลม</td></tr>`}</tbody></table></div></div>`;
  else if (section === "random") content.innerHTML = `<div class="admin-panel"><h3>สต็อกสุ่ม iPhone 399 บาท</h3><div class="payment-box">ต้องมีสต็อกจริงและยืนยันรายละเอียดก่อนเปิดบริการ</div><button class="btn btn-primary" onclick="toast('บันทึกการตั้งค่าทดสอบเรียบร้อย')">บันทึกการตั้งค่า</button></div>`;
  else content.innerHTML = `<div class="admin-panel"><div class="form-grid"><div class="field"><label>ชื่อร้าน</label><input value="ออล อิน เซอร์วิส แม็ค หลุดจำนำไอโฟน"></div><div class="field"><label>ลิงก์ LINE OA</label><input placeholder="https://line.me/..."></div></div><div class="form-grid"><div class="field"><label>ชื่อธนาคาร</label><input placeholder="กรอกชื่อธนาคาร"></div><div class="field"><label>ชื่อบัญชี</label><input placeholder="กรอกชื่อบัญชี"></div></div><div class="form-grid"><div class="field"><label>หมายเลขบัญชี / PromptPay</label><input placeholder="กรอกหมายเลข"></div><div class="field"><label>QR PromptPay</label><input type="file" accept="image/*"></div></div><button class="btn btn-primary" onclick="toast('บันทึกการตั้งค่าเรียบร้อย')">บันทึกและเผยแพร่</button></div>`;
};

window.oStatus = (id,status) => { const o=orders.find(x=>x.id===id); if(o){o.status=status;toast("อัปเดตสถานะคำสั่งซื้อ");}};

async function init() {
  const data = await api("/api/products");
  if (data?.length) products = data;
  renderHome();
}
init();
const productSeed = [
  { id: 1, model: "iPhone 15 Pro", storage: "256 GB", color: "Natural Titanium", price: 35900, condition: "สภาพ 98%", battery: "92%", status: "พร้อมขาย", image: "natural" },
  { id: 2, model: "iPhone 14 Pro", storage: "128 GB", color: "Deep Purple", price: 26900, condition: "สภาพ 97%", battery: "89%", status: "พร้อมขาย", image: "purple" },
  { id: 3, model: "iPhone 13", storage: "128 GB", color: "Midnight", price: 17900, condition: "สภาพ 96%", battery: "87%", status: "พร้อมขาย", image: "midnight" },
  { id: 4, model: "iPhone 12", storage: "64 GB", color: "Blue", price: 12900, condition: "สภาพ 95%", battery: "86%", status: "พร้อมขาย", image: "blue" }
];

const $ = (s, root = document) => root.querySelector(s);
const app = $("#app");
let products = [...productSeed];
let orders = [];
let claims = [];
let csrfToken = "";

async function api(path, options = {}) {
  try {
    const headers = new Headers(options.headers || {});
    if (csrfToken) headers.set("X-CSRF-Token", csrfToken);
    const res = await fetch(path, { ...options, headers, credentials: "same-origin" });
    if (res.status === 401 && path.includes("/api/admin")) {
      csrfToken = "";
    }
    if (res.ok) return await res.json();
  } catch (_) {}
  return null;
}

function phoneSvg(color = "#dfe3e7") {
  return `<div class="mini-phone" style="background:linear-gradient(150deg,#fff 0%,${color} 55%,#eef0f2 100%)"></div>`;
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}

function header() {
  return `
    <div class="topbar">รับประกัน 1 ปี • เครื่องไทยแท้ • ตรวจสอบ iCloud ก่อนส่งทุกเครื่อง</div>
    <div class="nav-wrap"><nav class="nav">
      <a class="brand" href="#top"><span class="brand-mark">อ</span><span class="brand-name">ออล อิน เซอร์วิส<small>IPHONE STORE</small></span></a>
      <div class="nav-links" id="navLinks">
        <a href="#products">สินค้าทั้งหมด</a><a href="#random">สุ่ม iPhone</a><a href="#installment">ผ่อน iPhone</a><a href="#warranty">รับประกัน</a><a href="#contact">ติดต่อเรา</a>
      </div>
      <div style="display:flex"><button class="icon-btn" onclick="openAdminLogin()" aria-label="ผู้ดูแล">👤</button><button class="icon-btn menu-btn" onclick="toggleMenu()" aria-label="เมนู">☰</button></div>
    </nav></div>`;
}

function productCard(p) {
  const colors = { natural:"#d1d0c9", purple:"#8d7da4", midnight:"#26303b", blue:"#7b98ad" };
  return `<article class="product-card">
    <div class="product-image"><span class="status">${p.status}</span>${phoneSvg(colors[p.image] || "#bbc2ca")}</div>
    <div class="product-body"><h3>${p.model}</h3><div class="spec">${p.storage} • ${p.color}</div><div class="spec">${p.condition} • แบตเตอรี่ ${p.battery}</div><div class="price">${Number(p.price).toLocaleString()} <span>บาท</span></div><button class="btn btn-outline" onclick="openCheckout(${p.id})">สั่งซื้อสินค้า</button></div>
  </article>`;
}

function renderHome() {
  app.innerHTML = `<div id="top">${header()}
    <section class="hero"><div class="hero-inner">
      <div><div class="eyebrow">Premium pre-owned iPhone</div><h1>iPhone คุณภาพ<br><span>ในราคาคุ้มค่า</span></h1><p>คัดสรร iPhone เครื่องแท้ ตรวจสอบ iCloud และ Activation Lock ก่อนวางจำหน่าย พร้อมรับประกัน 1 ปีจากออล อิน เซอร์วิส</p><div class="hero-actions"><a class="btn btn-primary" href="#products">เลือกดูสินค้า</a><a class="btn btn-light" href="#random">สุ่ม iPhone 399 บาท</a></div></div>
      <div class="hero-phone"><div class="phone-shell"><div class="phone-screen"><div class="island"></div></div></div></div>
    </div></section>
    <section class="section" id="products"><div class="section-head"><div><div class="eyebrow">Available now</div><h2>สินค้าพร้อมขาย</h2></div><p>${products.length} รายการ</p></div><div class="filters"><input id="search" class="search" placeholder="ค้นหา iPhone..." oninput="filterProducts()"><select id="modelFilter" class="filter" onchange="filterProducts()"><option value="">ทุกรุ่น</option><option>iPhone 15</option><option>iPhone 14</option><option>iPhone 13</option><option>iPhone 12</option></select><select id="priceFilter" class="filter" onchange="filterProducts()"><option value="">ทุกช่วงราคา</option><option value="15000">ต่ำกว่า 15,000 บาท</option><option value="25000">ต่ำกว่า 25,000 บาท</option><option value="35000">ต่ำกว่า 35,000 บาท</option></select></div><div class="product-grid" id="productGrid">${products.map(productCard).join("")}</div></section>
    <div class="feature-band"><div class="features"><div class="feature"><div class="feature-icon">✓</div><h3>เครื่องไทยแท้</h3><p>ตรวจสอบและยืนยันตัวเครื่องก่อนจัดส่ง</p></div><div class="feature"><div class="feature-icon">♢</div><h3>รับประกัน 1 ปี</h3><p>คุ้มครองปัญหาจากตัวเครื่องตามเงื่อนไข</p></div><div class="feature"><div class="feature-icon">◉</div><h3>ตรวจ iCloud</h3><p>ยืนยันสถานะพร้อมใช้งานก่อนนำมาขาย</p></div><div class="feature"><div class="feature-icon">▣</div><h3>จัดส่งทั่วไทย</h3><p>แพ็กอย่างดี พร้อมวิดีโอคอลก่อนส่งมอบ</p></div></div></div>
    <section class="section" id="random"><div class="service-grid"><div class="service-card gold"><div class="eyebrow" style="color:#fff3d6">Lucky Box</div><h3>สุ่ม iPhone 399 บาท</h3><p>ชำระเพียง 399 บาท และได้รับ iPhone จำนวน 1 เครื่อง ระบบสุ่มจากสต็อกที่แอดมินยืนยันเท่านั้น</p><button class="btn btn-light" onclick="openRandom()">ดูรายการและสุ่ม</button></div><div class="service-card navy" id="installment"><div class="eyebrow" style="color:#d7ad60">Flexible plan</div><h3>บริการผ่อน iPhone</h3><p>สำหรับลูกค้าที่ซื้อ iPhone ผ่านบริการผ่อน เครื่องจะไม่ถูกล็อก iCloud โดยทางร้าน กรุณาติดต่อแอดมินก่อนสมัครผ่อน</p><button class="btn btn-light" onclick="document.querySelector('#contact').scrollIntoView()">สอบถามผ่อน</button></div></div></section>
    <section class="section reviews" id="warranty"><div class="section-head"><div><div class="eyebrow">Customer story</div><h2>รีวิวจากลูกค้า</h2></div></div><div class="review-grid">${reviewHTML()}</div></section>
    <footer class="footer" id="contact"><div class="footer-inner"><div><a class="brand" href="#top" style="color:white"><span class="brand-mark" style="border-color:white">อ</span><span class="brand-name">ออล อิน เซอร์วิส<small style="color:#aeb8c6">IPHONE STORE</small></span></a><p style="color:#abb6c5;line-height:1.8;font-size:13px;margin-top:18px">ร้านจำหน่าย iPhone มือสองคุณภาพ ตรวจสอบทุกเครื่องก่อนส่งมอบ</p></div><div><h4>เมนู</h4><a href="#products">สินค้าทั้งหมด</a><a href="#random">สุ่ม iPhone</a><a href="#installment">ผ่อน iPhone</a></div><div><h4>บริการลูกค้า</h4><a href="#" onclick="openWarranty();return false">เงื่อนไขรับประกัน</a><a href="#" onclick="openTracking();return false">ติดตามคำสั่งซื้อ</a><a href="#" onclick="openClaim();return false">แจ้งเคลม</a></div><div><h4>ติดต่อร้าน</h4><a href="#" onclick="openLine();return false">แอด LINE ติดต่อแอดมิน</a><a href="#contact">แผนที่ร้าน</a></div></div><div class="footer-bottom"><span>© 2026 ออล อิน เซอร์วิส</span><span>Privacy & PDPA</span></div></footer>
  </div>`;
}

function reviewHTML() {
  return `<div class="review-card" style="grid-column:1/-1"><div class="stars">☆ ☆ ☆ ☆ ☆</div><p>ยังไม่มีรีวิวลูกค้าจริงที่ได้รับอนุญาตให้เผยแพร่ในระบบนี้</p><div class="spec">ลูกค้าสามารถอ่านรีวิวจากการอนุมัติของแอดมินเท่านั้น</div></div>`;
}

function filterProducts() {
  const q = ($("#search")?.value || "").toLowerCase();
  const model = $("#modelFilter")?.value || "";
  const price = Number($("#priceFilter")?.value || 0);
  const filtered = products.filter(p => (!q || `${p.model} ${p.color}`.toLowerCase().includes(q)) && (!model || p.model.includes(model)) && (!price || p.price < price));
  $("#productGrid").innerHTML = filtered.map(productCard).join("") || `<p style="grid-column:1/-1;color:#687386">ไม่พบสินค้าที่ตรงกับเงื่อนไข</p>`;
}

window.toggleMenu = () => $("#navLinks").classList.toggle("open");

function modal(content, wide=false) {
  document.body.insertAdjacentHTML("beforeend", `<div class="modal-backdrop" onclick="if(event.target===this)this.remove()"><div class="modal ${wide?'wide':''}">${content}</div></div>`);
}
function closeModal() { $(".modal-backdrop")?.remove(); }

window.openCheckout = id => {
  const p = products.find(x => x.id === id);
  if (!p) return;
  modal(`<div class="modal-head"><h2>สั่งซื้อสินค้า</h2><button class="close" onclick="closeModal()">×</button></div>
    <div class="checkout-summary"><strong>${p.model} • ${p.storage}</strong><div class="spec">${p.color}</div><div class="checkout-total" style="margin-top:12px"><span>ยอดชำระ</span><span>${p.price.toLocaleString()} บาท</span></div></div>
    <div id="checkoutStep"><div class="form-grid"><div class="field"><label>ชื่อ</label><input id="cName" required maxlength="60"></div><div class="field"><label>นามสกุล</label><input id="cSurname" required maxlength="60"></div></div><div class="form-grid"><div class="field"><label>บ้านเลขที่</label><input id="cHouse" maxlength="100"></div><div class="field"><label>หมู่ที่</label><input id="cMoo" maxlength="20"></div></div><div class="form-grid"><div class="field"><label>ตำบล / แขวง</label><input id="cSubdistrict" maxlength="100"></div><div class="field"><label>อำเภอ / เขต</label><input id="cDistrict" maxlength="100"></div></div><div class="form-grid"><div class="field"><label>จังหวัด</label><input id="cProvince" maxlength="100"></div><div class="field"><label>รหัสไปรษณีย์</label><input id="cZip" inputmode="numeric" maxlength="5"></div></div><div class="field"><label>เบอร์โทรศัพท์</label><input id="cPhone" inputmode="tel" maxlength="20"></div><label style="display:flex;gap:8px;align-items:flex-start;font-size:12px;color:#687386;margin:10px 0 16px"><input id="pdpaConsent" type="checkbox"> ยินยอมให้ร้านเก็บข้อมูลที่อยู่และเบอร์โทรศัพท์เพื่อจัดส่งและติดต่อคำสั่งซื้อเท่านั้น และยอมรับประกาศความเป็นส่วนตัว</label><button class="btn btn-primary" style="width:100%" onclick="checkoutPayment(${p.id})">ดำเนินการชำระเงิน</button></div>`);
};

window.checkoutPayment = id => {
  const required = ["cName","cSurname","cHouse","cSubdistrict","cDistrict","cProvince","cZip","cPhone"].every(x => $(`#${x}`).value.trim());
  if (!required) return toast("กรุณากรอกข้อมูลที่อยู่และเบอร์โทรให้ครบ");
  if (!$("#pdpaConsent").checked) return toast("กรุณาอ่านและยินยอมประกาศความเป็นส่วนตัว");
  const p = products.find(x => x.id === id);
  $("#checkoutStep").innerHTML = `<div class="payment-box"><strong>PromptPay สำหรับชำระเงิน</strong><div class="qr"></div><div>${p.price.toLocaleString()} บาท</div><div class="spec">ระบบยังไม่เชื่อมต่อผู้ให้บริการชำระเงินจริง</div></div><div class="field"><label>แนบสลิปการโอนเงิน</label><input type="file" accept="image/*"></div><button class="btn btn-primary" style="width:100%" onclick="submitOrder(${p.id})">ยืนยันการสั่งซื้อ</button>`;
};

window.submitOrder = async id => {
  const p = products.find(x => x.id === id);
  const order = { id: "AIS-" + Date.now().toString().slice(-8), product: p.model, price: p.price, name: $("#cName").value + " " + $("#cSurname").value, phone: $("#cPhone").value, status: "รอตรวจสอบการชำระเงิน", date: new Date().toLocaleDateString("th-TH") };
  const result = await api("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: order.id,
      product_id: p.id,
      name: order.name,
      phone: order.phone,
      address: `${$("#cHouse").value} หมู่ ${$("#cMoo").value} ต.${$("#cSubdistrict").value} อ.${$("#cDistrict").value} จ.${$("#cProvince").value} ${$("#cZip").value}`,
      amount: p.price
    })
  });
  if (!result?.ok) return toast("ไม่สามารถบันทึกคำสั่งซื้อได้ กรุณาลองใหม่");
  orders.push(order);
  closeModal();
  modal(`<div style="text-align:center;padding:22px"><div style="font-size:46px">❤️</div><h2>ขอบคุณสำหรับคำสั่งซื้อครับ</h2><p>ทางร้านจะวิดีโอคอลให้ลูกค้าดูขั้นตอนการแพ็กสินค้าภายในวันพรุ่งนี้ และจะแจ้งเลขพัสดุให้ทราบหลังจัดส่งเรียบร้อยครับ</p><p>ขอบคุณที่ไว้วางใจร้านออล อิน เซอร์วิส แม็ค หลุดจำนำไอโฟนครับ</p><div class="checkout-summary"><strong>เลขที่คำสั่งซื้อ</strong><div style="font-size:20px">${order.id}</div></div><button class="btn btn-primary" onclick="closeModal()">ปิด</button></div>`);
};

window.openTracking = () => modal(`<div class="modal-head"><h2>ติดตามคำสั่งซื้อ</h2><button class="close" onclick="closeModal()">×</button></div><div class="field"><label>เลขที่คำสั่งซื้อ</label><input id="trackId" placeholder="AIS-XXXXXXXX"></div><div class="field"><label>เบอร์โทรศัพท์ยืนยัน</label><input id="trackPhone"></div><button class="btn btn-primary" style="width:100%" onclick="trackOrder()">ตรวจสอบสถานะ</button><div id="trackResult"></div>`);
window.trackOrder = async () => {
  const id = $("#trackId").value.trim();
  const phone = $("#trackPhone").value.trim();
  if (!id || !phone) return toast("กรอกเลขคำสั่งซื้อและเบอร์โทรศัพท์ยืนยัน");
  const o = await api("/api/orders/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, phone })
  });
  $("#trackResult").innerHTML = o?.id
    ? `<div class="checkout-summary" style="margin-top:14px"><strong>${o.id}</strong><div class="spec">การชำระเงิน: ${o.payment_status}</div><div class="spec">สถานะคำสั่งซื้อ: ${o.order_status}</div></div>`
    : `<p style="margin-top:14px;color:#687386">ไม่พบคำสั่งซื้อในระบบนี้ หรือข้อมูลยืนยันไม่ถูกต้อง</p>`;
};

window.openRandom = () => modal(`<div class="modal-head"><h2>สุ่ม iPhone 399 บาท</h2><button class="close" onclick="closeModal()">×</button></div><p>ระบบสุ่มจากสินค้าที่ยืนยันสต็อกจริงเท่านั้น กรุณาตรวจสอบเงื่อนไขก่อนชำระเงิน</p><div class="table-wrap"><table><thead><tr><th>รุ่น</th><th>ความจุ</th><th>สภาพ</th><th>สต็อก</th></tr></thead><tbody><tr><td>iPhone 13</td><td>128 GB</td><td>สภาพ 96%</td><td>2</td></tr><tr><td>iPhone 12</td><td>64 GB</td><td>สภาพ 95%</td><td>1</td></tr></tbody></table></div><div class="payment-box" style="margin-top:16px"><strong>ค่าบริการ 399 บาท</strong><div class="spec">ยังไม่เปิดชำระเงินจริงจนกว่าผู้ดูแลยืนยันสต็อก</div></div>`);

window.openWarranty = () => modal(`<div class="modal-head"><h2>เงื่อนไขรับประกัน 1 ปี</h2><button class="close" onclick="closeModal()">×</button></div><h3>รับประกัน 1 ปี เครื่องไทยแท้</h3><p>สินค้ารับประกัน 1 ปีนับจากวันที่ลูกค้าได้รับสินค้า</p><h4>สิ่งที่อยู่ในการรับประกัน</h4><ul><li>ปัญหาการทำงานที่เกิดจากความผิดปกติภายในตัวเครื่อง</li><li>อาการขัดข้องที่ตรวจสอบแล้วว่าเกิดจากตัวเครื่อง</li></ul><h4>สิ่งที่ไม่อยู่ในการรับประกัน</h4><ul><li>เครื่องตก กระแทก แตก บุบ หรือเกิดจากอุบัติเหตุ</li><li>เครื่องโดนน้ำ ความชื้น หรือของเหลว</li><li>การดัดแปลงหรือซ่อมโดยร้าน/บุคคลภายนอก</li></ul><p class="spec">เงื่อนไขนี้ไม่ตัดสิทธิ์ของผู้บริโภคตามกฎหมาย</p>`);

window.openClaim = () => modal(`<div class="modal-head"><h2>แจ้งเคลมสินค้า</h2><button class="close" onclick="closeModal()">×</button></div><div class="form-grid"><div class="field"><label>เลขที่คำสั่งซื้อ</label><input id="claimOrder" maxlength="30"></div><div class="field"><label>ชื่อผู้สั่งซื้อ</label><input id="claimName" maxlength="120"></div></div><div class="field"><label>อาการและรายละเอียด</label><textarea id="claimDetail" rows="4" maxlength="2000"></textarea></div><div class="field"><label>รูปภาพหรือวิดีโอประกอบ</label><input type="file" accept="image/*,video/*" disabled><div class="spec">การอัปโหลดหลักฐานยังไม่เปิดให้ใช้งานจนกว่าระบบจัดเก็บไฟล์ปลอดภัยพร้อมใช้งาน</div></div><label style="display:flex;gap:8px;align-items:flex-start;font-size:12px;color:#687386;margin:10px 0"><input id="claimConsent" type="checkbox"> ยินยอมให้ร้านใช้ข้อมูลคำสั่งซื้อและรายละเอียดเพื่อประเมินและดำเนินการเคลมเท่านั้น</label><button class="btn btn-primary" onclick="submitClaim()">ส่งข้อมูลแจ้งเคลม</button>`);
window.submitClaim = async () => {
  if (!$("#claimOrder").value || !$("#claimName").value) return toast("กรุณากรอกเลขคำสั่งซื้อและชื่อ");
  if (!$("#claimDetail").value) return toast("กรุณากรอกอาการและรายละเอียด");
  if (!$("#claimConsent").checked) return toast("กรุณาให้ความยินยอมเพื่อดำเนินการเคลม");
  const claim = { id:"CL-"+Date.now().toString().slice(-6), order:$("#claimOrder").value, name:$("#claimName").value, status:"รับเรื่องแล้ว" };
  claims.push(claim);
  const result = await api("/api/claims", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: claim.id, order_id: claim.order, name: claim.name, detail: $("#claimDetail").value })
  });
  if (!result?.ok) return toast("ไม่สามารถบันทึกคำขอเคลมได้ กรุณาลองใหม่");
  closeModal(); toast("ส่งคำขอเคลมเรียบร้อย ทีมงานจะตรวจสอบและติดต่อกลับ");
};

window.openLine = () => modal(`<div class="modal-head"><h2>ติดต่อแอดมินผ่าน LINE</h2><button class="close" onclick="closeModal()">×</button></div><div class="payment-box"><strong>ยังไม่ได้ตั้งค่าลิงก์ LINE OA</strong><p class="spec">แอดมินสามารถเพิ่มลิงก์ได้จากระบบหลังบ้าน</p></div>`);

window.openAdminLogin = () => {
  modal(`<div class="modal-head"><h2>เข้าสู่ระบบผู้ดูแล</h2><button class="close" onclick="closeModal()">×</button></div><div class="field"><label>ชื่อผู้ใช้</label><input id="adminUser" value="admin"></div><div class="field"><label>รหัสผ่าน</label><input id="adminPass" type="password"></div><button class="btn btn-primary" style="width:100%" onclick="adminLogin()">เข้าสู่ระบบ</button><p class="spec">บัญชีทดสอบ: admin / admin123</p>`);
};

window.adminLogin = async () => {
  const username = $("#adminUser").value;
  const password = $("#adminPass").value;
  const result = await api("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  if (result?.ok) {
    csrfToken = result.csrf;
    closeModal();
    renderAdmin();
  } else {
    toast(result?.error || "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
  }
};

function renderAdmin() {
  app.innerHTML = `<div class="admin-layout"><aside class="admin-sidebar"><a class="brand"><span class="brand-mark">อ</span><span class="brand-name">Admin<small>ออล อิน เซอร์วิส</small></span></a><nav class="admin-nav"><button class="active" onclick="adminPanel('overview')">ภาพรวมร้านค้า</button><button onclick="adminPanel('products')">จัดการสินค้า</button><button onclick="adminPanel('orders')">จัดการคำสั่งซื้อ</button><button onclick="adminPanel('payments')">ตรวจสอบสลิป</button><button onclick="adminPanel('reviews')">จัดการรีวิว</button><button onclick="adminPanel('warranty')">รับประกันและเคลม</button><button onclick="adminPanel('random')">สต็อกสุ่ม 399 บาท</button><button onclick="adminPanel('settings')">ตั้งค่าร้านและ LINE</button></nav></aside><main class="admin-main"><div class="admin-top"><div><div class="eyebrow">Admin dashboard</div><h2 id="adminTitle">ภาพรวมร้านค้า</h2></div><button class="btn btn-outline" onclick="renderHome()">กลับหน้าร้าน</button></div><div id="adminContent"></div></main></div>`;
  adminPanel("overview");
}

window.adminPanel = section => {
  document.querySelectorAll(".admin-nav button").forEach(b => b.classList.remove("active"));
  const b = [...document.querySelectorAll(".admin-nav button")].find(x => x.getAttribute("onclick")?.includes(section));
  b?.classList.add(section === "overview" ? "active" : "active");
  const titles = {overview:"ภาพรวมร้านค้า",products:"จัดการสินค้า",orders:"จัดการคำสั่งซื้อ",payments:"ตรวจสอบสลิป",reviews:"จัดการรีวิว",warranty:"รับประกันและเคลม",random:"สต็อกสุ่ม 399 บาท",settings:"ตั้งค่าร้านและ LINE"};
  $("#adminTitle").textContent = titles[section];
  const content = $("#adminContent");
  if (section === "overview") content.innerHTML = `<div class="stats"><div class="stat"><span>ผู้เข้าชม</span><strong>1,284</strong></div><div class="stat"><span>คำสั่งซื้อ</span><strong>${orders.length}</strong></div><div class="stat"><span>ยอดขาย</span><strong>${orders.reduce((a,o)=>a+o.price,0).toLocaleString()} ฿</strong></div><div class="stat"><span>สินค้าพร้อมขาย</span><strong>${products.length}</strong></div></div><div class="admin-panel"><h3>กิจกรรมล่าสุด</h3><div class="table-wrap"><table><thead><tr><th>รายการ</th><th>สถานะ</th><th>เวลา</th></tr></thead><tbody>${orders.length ? orders.map(o=>`<tr><td>${o.id}</td><td><span class="badge">${o.status}</span></td><td>วันนี้</td></tr>`).join("") : `<tr><td>ยังไม่มีคำสั่งซื้อในระบบทดสอบ</td><td><span class="badge">พร้อมใช้งาน</span></td><td>—</td></tr>`}</tbody></table></div></div>`;
  else if (section === "products") content.innerHTML = `<div class="admin-panel"><div style="display:flex;justify-content:space-between;margin-bottom:14px"><h3 style="margin:0">รายการสินค้า</h3><button class="btn btn-primary" onclick="toast('ฟอร์มเพิ่มสินค้าพร้อมเชื่อมต่อฐานข้อมูล')">+ เพิ่มสินค้า</button></div><div class="table-wrap"><table><thead><tr><th>รุ่น</th><th>ความจุ</th><th>ราคา</th><th>สต็อก</th><th>จัดการ</th></tr></thead><tbody>${products.map(p=>`<tr><td>${p.model}</td><td>${p.storage}</td><td>${p.price.toLocaleString()} บาท</td><td>1</td><td><button class="btn btn-outline" style="height:34px" onclick="toast('กำลังแก้ไข ${p.model}')">แก้ไข</button></td></tr>`).join("")}</tbody></table></div></div>`;
  else if (section === "orders") content.innerHTML = `<div class="admin-panel"><h3>คำสั่งซื้อ</h3><div class="table-wrap"><table><thead><tr><th>เลขที่</th><th>ลูกค้า</th><th>สินค้า</th><th>ยอดรวม</th><th>สถานะ</th></tr></thead><tbody>${orders.length ? orders.map(o=>`<tr><td>${o.id}</td><td>${o.name}</td><td>${o.product}</td><td>${o.price.toLocaleString()} บาท</td><td><select onchange="oStatus('${o.id}',this.value)"><option>${o.status}</option><option>ชำระเงินแล้ว</option><option>กำลังเตรียมสินค้า</option><option>รอจัดส่ง</option><option>จัดส่งแล้ว</option><option>สำเร็จ</option><option>ยกเลิก</option></select></td></tr>`).join("") : `<tr><td colspan="5" style="color:#687386">ยังไม่มีคำสั่งซื้อ</td></tr>`}</tbody></table></div></div>`;
  else if (section === "payments") content.innerHTML = `<div class="admin-panel"><h3>ตรวจสอบสลิป</h3><p class="spec">รายการชำระเงินจะปรากฏหลังลูกค้าแนบสลิปและข้อมูลเชื่อมต่อธนาคารพร้อมใช้งาน</p><div class="payment-box">ยังไม่มีสลิปรอตรวจสอบ</div></div>`;
  else if (section === "reviews") content.innerHTML = `<div class="admin-panel"><h3>จัดการรีวิว</h3>${reviewHTML()}<div style="margin-top:16px"><button class="btn btn-primary" onclick="toast('ฟอร์มเพิ่มรีวิวพร้อมใช้งาน')">เพิ่มรีวิว</button></div></div>`;
  else if (section === "warranty") content.innerHTML = `<div class="admin-panel"><h3>รายการแจ้งเคลม</h3><div class="table-wrap"><table><thead><tr><th>เลขเคลม</th><th>คำสั่งซื้อ</th><th>ลูกค้า</th><th>สถานะ</th></tr></thead><tbody>${claims.length ? claims.map(c=>`<tr><td>${c.id}</td><td>${c.order}</td><td>${c.name}</td><td><span class="badge">${c.status}</span></td></tr>`).join("") : `<tr><td colspan="4" style="color:#687386">ยังไม่มีรายการแจ้งเคลม</td></tr>`}</tbody></table></div></div>`;
  else if (section === "random") content.innerHTML = `<div class="admin-panel"><h3>สต็อกสุ่ม iPhone 399 บาท</h3><div class="payment-box">ต้องมีสต็อกจริงและยืนยันรายละเอียดก่อนเปิดบริการ</div><button class="btn btn-primary" onclick="toast('บันทึกการตั้งค่าทดสอบเรียบร้อย')">บันทึกการตั้งค่า</button></div>`;
  else content.innerHTML = `<div class="admin-panel"><div class="form-grid"><div class="field"><label>ชื่อร้าน</label><input value="ออล อิน เซอร์วิส แม็ค หลุดจำนำไอโฟน"></div><div class="field"><label>ลิงก์ LINE OA</label><input placeholder="https://line.me/..."></div></div><div class="form-grid"><div class="field"><label>ชื่อธนาคาร</label><input placeholder="กรอกชื่อธนาคาร"></div><div class="field"><label>ชื่อบัญชี</label><input placeholder="กรอกชื่อบัญชี"></div></div><div class="form-grid"><div class="field"><label>หมายเลขบัญชี / PromptPay</label><input placeholder="กรอกหมายเลข"></div><div class="field"><label>QR PromptPay</label><input type="file" accept="image/*"></div></div><button class="btn btn-primary" onclick="toast('บันทึกการตั้งค่าเรียบร้อย')">บันทึกและเผยแพร่</button></div>`;
};

window.oStatus = (id,status) => { const o=orders.find(x=>x.id===id); if(o){o.status=status;toast("อัปเดตสถานะคำสั่งซื้อ");}};

async function init() {
  const data = await api("/api/products");
  if (data?.length) products = data;
  renderHome();
}
init();
