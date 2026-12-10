const defaultPhotos = [
  {
    url: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=80",
    caption: "Front Porch & Shaded Driveway"
  },
  {
    url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=700&q=80",
    caption: "Open Living & Dining Room"
  },
  {
    url: "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=700&q=80",
    caption: "Master Bedroom (Air-Cond)"
  },
  {
    url: "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=700&q=80",
    caption: "Full Kitchen & Coway Dispenser"
  },
  {
    url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=700&q=80",
    caption: "Pantai Teluk Ketapang (4 mins walk)"
  }
];

let photos = JSON.parse(localStorage.getItem("pantaiTeduhPhotos")) || defaultPhotos;
let bookedRanges = JSON.parse(localStorage.getItem("pantaiTeduhBookedRanges")) || [
  { checkIn: "2026-12-25", checkOut: "2026-12-27", guest: "Reserved" }
];
let discountRate = 0;

const todayStr = new Date().toISOString().split("T")[0];
["heroIn", "heroOut", "bookIn", "bookOut"].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.min = todayStr;
});

function renderPhotos() {
  const bento = document.getElementById("bentoGrid");
  const topFive = photos.slice(0, 5);
  bento.innerHTML = topFive.map((p, i) => `
    <div class="bento-item ${i === 0 ? 'main-photo' : ''}" onclick="openGalleryModal()">
      <img src="${p.url}" alt="${p.caption}" />
      <span class="photo-caption">${p.caption}</span>
    </div>
  `).join("");

  document.getElementById("photoCount").textContent = photos.length;
  document.getElementById("fullGalleryGrid").innerHTML = photos.map(p => `
    <div>
      <img src="${p.url}" alt="${p.caption}" />
      <p style="font-size:0.85rem; margin-top:0.35rem; font-weight:600;">${p.caption}</p>
    </div>
  `).join("");
}

function transferDatesToBooking() {
  const hIn = document.getElementById("heroIn").value;
  const hOut = document.getElementById("heroOut").value;
  if (hIn) document.getElementById("bookIn").value = hIn;
  if (hOut) document.getElementById("bookOut").value = hOut;
  calculateStay();
  document.getElementById("rooms-rates").scrollIntoView({ behavior: "smooth" });
}

function isDateOverlapping(startStr, endStr) {
  const start = new Date(startStr);
  const end = new Date(endStr);
  return bookedRanges.some(range => {
    const bStart = new Date(range.checkIn);
    const bEnd = new Date(range.checkOut);
    return start < bEnd && end > bStart;
  });
}

function applyPromo() {
  const code = document.getElementById("promoInput").value.trim().toUpperCase();
  const status = document.getElementById("bookingStatus");
  if (code === "CUTI10") {
    discountRate = 0.10;
    status.className = "status-msg status-success";
    status.textContent = "Promo code CUTI10 applied (10% off nightly total).";
  } else {
    discountRate = 0;
    status.className = "status-msg status-error";
    status.textContent = "Invalid promo code. Try CUTI10.";
  }
  calculateStay();
}

function calculateStay() {
  const inVal = document.getElementById("bookIn").value;
  const outVal = document.getElementById("bookOut").value;
  const breakdown = document.getElementById("priceBreakdown");
  const status = document.getElementById("bookingStatus");
  const waLink = document.getElementById("waDynamicLink");

  if (!inVal || !outVal) return null;

  const d1 = new Date(inVal);
  const d2 = new Date(outVal);
  const nights = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));

  if (nights <= 0) {
    breakdown.innerHTML = `<div class="status-error">Check-out date must be after check-in date.</div>`;
    return null;
  }

  if (isDateOverlapping(inVal, outVal)) {
    status.className = "status-msg status-error";
    status.textContent = "Sorry, one or more selected dates are already booked. Please choose other dates.";
    return null;
  } else if (status.textContent.includes("already booked")) {
    status.textContent = "";
  }

  let subtotal = 0;
  let weekendNights = 0;
  let weekdayNights = 0;

  for (let i = 0; i < nights; i++) {
    const cur = new Date(d1);
    cur.setDate(d1.getDate() + i);
    const day = cur.getDay();
    if (day === 4 || day === 5 || day === 6) {
      subtotal += 280;
      weekendNights++;
    } else {
      subtotal += 250;
      weekdayNights++;
    }
  }

  const discount = Math.round(subtotal * discountRate);
  const deposit = 100;
  const grandTotal = subtotal - discount + deposit;

  breakdown.innerHTML = `
    ${weekdayNights ? `<div class="price-line"><span>${weekdayNights} weekday night(s) &times; RM 250</span><span>RM ${weekdayNights * 250}</span></div>` : ""}
    ${weekendNights ? `<div class="price-line"><span>${weekendNights} weekend night(s) &times; RM 280</span><span>RM ${weekendNights * 280}</span></div>` : ""}
    ${discount ? `<div class="price-line" style="color:var(--success-green);"><span>Promo Discount (10%)</span><span>- RM ${discount}</span></div>` : ""}
    <div class="price-line"><span>Refundable Security Deposit</span><span>RM 100</span></div>
    <div class="price-total"><span>Total Payable</span><span>RM ${grandTotal}</span></div>
  `;

  const waMsg = encodeURIComponent(
    `Assalamualaikum Homestay Pantai Teduh! I'd like to book:\n• Check-in: ${inVal}\n• Check-out: ${outVal} (${nights} nights)\n• Estimated Total: RM ${grandTotal} (incl. RM100 deposit)`
  );
  waLink.href = `https://wa.me/60123456789?text=${waMsg}`;

  return { inVal, outVal, nights, grandTotal };
}

function handleDirectBooking(e) {
  e.preventDefault();
  const status = document.getElementById("bookingStatus");
  const name = document.getElementById("guestName").value.trim();
  const phone = document.getElementById("guestPhone").value.trim();
  const stay = calculateStay();

  if (!stay) return;

  if (name.length < 3) {
    status.className = "status-msg status-error";
    status.textContent = "Please enter your full name (at least 3 characters).";
    return;
  }

  if (!/^01[0-9]-?[0-9]{7,8}$/.test(phone)) {
    status.className = "status-msg status-error";
    status.textContent = "Please enter a valid Malaysian phone number (e.g. 012-3456789).";
    return;
  }

  bookedRanges.push({ checkIn: stay.inVal, checkOut: stay.outVal, guest: name });
  localStorage.setItem("pantaiTeduhBookedRanges", JSON.stringify(bookedRanges));

  const ref = "PT-" + Math.floor(100000 + Math.random() * 900000);
  status.className = "status-msg status-success";
  status.innerHTML = `<strong>Dates Held (${ref})!</strong> Thank you, ${name}. Your dates (${stay.inVal} to ${stay.outVal}) are now blocked on our calendar. Click "Send Dates Directly via WhatsApp" to complete check-in details.`;
}

function addHostPhoto(e) {
  e.preventDefault();
  const caption = document.getElementById("photoCaptionInput").value.trim();
  const file = document.getElementById("photoFileInput").files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    photos.unshift({ url: evt.target.result, caption });
    localStorage.setItem("pantaiTeduhPhotos", JSON.stringify(photos));
    renderPhotos();
    closeModal("uploadModal");
    e.target.reset();
  };
  reader.readAsDataURL(file);
}

function openGalleryModal() { document.getElementById("galleryModal").classList.add("active"); }
function openUploadModal() { document.getElementById("uploadModal").classList.add("active"); }
function closeModal(id) { document.getElementById(id).classList.remove("active"); }

renderPhotos();