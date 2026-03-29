// ================= DATA =================
let bill={invoiceNo:'',plate:'',car:'',mileage:'',battery:'',price:0,payment:'cash',place:'',image:'',timestamp:0};
let bills=[];
let editingIndex=null;
let invoiceCounter=0;

// ================= DOM =================
const plateInput=document.getElementById('plate');
const carInput=document.getElementById('car');
const mileageInput=document.getElementById('mileage');
const batteryInput=document.getElementById('battery');
const priceInput=document.getElementById('price');
const placeInput=document.getElementById('place');
const previewImage=document.getElementById('previewImage');
const totalDisplay=document.getElementById('totalDisplay');
const recordsContainer=document.getElementById('recordsContainer');
const searchInput=document.getElementById('searchInput');
const cashBtn=document.getElementById('cashBtn');
const qrBtn=document.getElementById('qrBtn');

// ================= AUTO =================
plateInput.addEventListener('input',()=>plateInput.value=plateInput.value.toUpperCase());
priceInput.addEventListener('input',()=>totalDisplay.innerText="RM "+(Number(priceInput.value)||0));
searchInput.addEventListener('input',render);

// ================= PAYMENT =================
cashBtn.onclick=()=>{bill.payment='cash';updatePayment();}
qrBtn.onclick=()=>{bill.payment='qr';updatePayment();}
function updatePayment(){
  cashBtn.classList.toggle('active',bill.payment==='cash');
  qrBtn.classList.toggle('active',bill.payment==='qr');
}

// ================= IMAGE =================
function selectImage(camera){
  const input=document.createElement('input');
  input.type='file'; input.accept='image/*';
  if(camera) input.capture='environment';
  input.onchange=e=>{
    const file=e.target.files[0]; if(!file) return;
    const reader=new FileReader();
    reader.onload=ev=>{
      const img=new Image();
      img.onload=()=>{
        const canvas=document.createElement('canvas');
        let w=img.width,h=img.height;
        if(w>800){h*=800/w;w=800;}
        canvas.width=w; canvas.height=h;
        canvas.getContext('2d').drawImage(img,0,0,w,h);
        bill.image=canvas.toDataURL('image/jpeg',0.7);
        previewImage.src=bill.image;
        previewImage.style.display='block';
      };
      img.src=ev.target.result;
    };
    reader.readAsDataURL(file);
  };
  input.click();
}

// ================= SAVE =================
function saveBill(){
  bill.plate=plateInput.value.trim();
  bill.car=carInput.value.trim();
  bill.mileage=mileageInput.value.trim();
  bill.battery=batteryInput.value.trim();
  bill.price=Number(priceInput.value);
  bill.place=placeInput.value.trim();

  if(!bill.plate||!bill.car||!bill.battery||!bill.price||bill.price<=0||isNaN(bill.price)){
    alert("Isi semua maklumat!");
    return;
  }

  const now=new Date();
  const data={...bill, timestamp:now.getTime(), date:now.toLocaleDateString(), time:now.toLocaleTimeString()};

  if(editingIndex!==null){
    bills[editingIndex]=data;
    editingIndex=null;
  }else{
    invoiceCounter++;
    data.invoiceNo=`INV-${String(invoiceCounter).padStart(5,'0')}`;
    bills.push(data);
    localStorage.setItem('invoiceCounter',invoiceCounter);
  }

  localStorage.setItem('bills',JSON.stringify(bills));
  resetForm();
  render();
}

// ================= RESET =================
function resetForm(){
  bill={invoiceNo:'',plate:'',car:'',mileage:'',battery:'',price:0,payment:'cash',place:'',image:'',timestamp:0};
  plateInput.value=carInput.value=mileageInput.value=batteryInput.value=priceInput.value=placeInput.value='';
  previewImage.style.display='none';
  totalDisplay.innerText="RM 0";
  updatePayment();
}

// ================= RENDER =================
function render(){
  const term=searchInput.value.toLowerCase();
  recordsContainer.innerHTML='';
  [...bills].sort((a,b)=>b.timestamp-a.timestamp)
    .filter(b=>!term||b.plate.toLowerCase().includes(term)||b.car.toLowerCase().includes(term)||b.invoiceNo.toLowerCase().includes(term))
    .forEach(b=>{
      const i=bills.findIndex(x=>x.invoiceNo===b.invoiceNo);
      const div=document.createElement('div');
      div.className='record-item';
      div.innerHTML=`
        <b>${b.invoiceNo}</b> - ${b.plate}<br>
        ${b.car} | ${b.mileage} KM | ${b.battery}<br>
        RM ${b.price} | ${b.payment}<br>
        ${b.image?`<img src="${b.image}">`:''}
        <div class="record-actions">
          <button class="edit">Edit</button>
          <button class="delete">Delete</button>
          <button class="wa">WhatsApp</button>
        </div>`;
      
      div.querySelector('.edit').onclick=()=>{
        editingIndex=i;
        bill={...b};
        plateInput.value=b.plate;
        carInput.value=b.car;
        mileageInput.value=b.mileage;
        batteryInput.value=b.battery;
        priceInput.value=b.price;
        placeInput.value=b.place;
        totalDisplay.innerText="RM "+b.price;
        if(b.image){previewImage.src=b.image;previewImage.style.display='block';}
        updatePayment();
      };

      div.querySelector('.delete').onclick=()=>{
        if(confirm("Delete?")){
          bills.splice(i,1);
          localStorage.setItem('bills',JSON.stringify(bills));
          render();
        }
      };

      div.querySelector('.wa').onclick=()=>{sendWhatsApp(b);};

      recordsContainer.appendChild(div);
    });
  updateSummary();
}

// ================= SUMMARY =================
function updateSummary(){
  document.getElementById('numBills').textContent=bills.length;
  document.getElementById('grandSales').textContent="RM "+bills.reduce((s,b)=>s+b.price,0);

  const now=new Date();
  const monthly=bills.filter(b=>{
    const d=new Date(b.timestamp);
    return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
  });
  document.getElementById('monthlySales').textContent="RM "+monthly.reduce((s,b)=>s+b.price,0);
}

// ================= CSV =================
function exportCSV(){
  if(bills.length===0){alert("Tiada data!");return;}
  let csv="InvoiceNo,Date,Time,Plate,Car,Mileage,Battery,Price,Payment,Place\n";
  bills.forEach(b=>{
    csv+=`"${b.invoiceNo}","${b.date}","${b.time}","${b.plate}","${b.car}","${b.mileage}","${b.battery}","${b.price}","${b.payment}","${b.place||''}"\n`;
  });
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=`invoice-${new Date().toISOString().slice(0,10)}.csv`;
  link.click();
}

// ================= CLEAR =================
function clearAll(){
  if(confirm("Padam semua data?")){
    bills=[];
    invoiceCounter=0;
    localStorage.clear();
    render();
  }
}

// ================= WHATSAPP =================
function sendWhatsApp(data=null){
  let d = data;
  if(!d){
    if(bills.length>0){ d=bills[bills.length-1]; }
    else { alert("Tiada data!"); return; }
  }

  const msg=`🔋 BATTERY INVOICE

Invoice : ${d.invoiceNo}
Plate   : ${d.plate}
Car     : ${d.car}
Mileage : ${d.mileage} KM
Battery : ${d.battery}
Price   : RM ${d.price}
Payment : ${d.payment.toUpperCase()}
Location: ${d.place || '-'}

Date    : ${d.date}

(Sila attach gambar manual jika perlu)`;

  window.open('https://wa.me/?text='+encodeURIComponent(msg));
}

// ================= LOAD =================
(function(){
  try{
    bills=JSON.parse(localStorage.getItem('bills'))||[];
    invoiceCounter=parseInt(localStorage.getItem('invoiceCounter'))||0;
  }catch{bills=[];}
  render();
  updatePayment();
})();