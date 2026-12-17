// Texts for round two: Riau region, website login, node apps, trip tracker, buyer scan, data requests, phone tools.
export const v2Id = {
  'node.village4': 'Desa Tanah Merah (Riau)', 'region.sulut': 'Sulawesi Utara', 'region.riau': 'Riau (Indragiri Hilir)', 'region.all': 'Semua wilayah',
  'actor.COOP-21': 'Koperasi Tani Indragiri', 'actor.FARMER-81': 'Petani anggota (Bu Siti)', 'actor.FARMER-84': 'Petani (Pak Joko)', 'actor.FARMER-87': 'Petani (Bu Rahma)',
  'actor.COLL-41': 'Pengumpul Pak Hendra', 'actor.MILL-07': 'Pabrik Kelapa Indragiri', 'actor.LAB-05': 'Lab mutu Pekanbaru', 'actor.WH-12': 'Gudang Tembilahan',
  'actor.CARR-41': 'Tongkang Sungai Indragiri', 'actor.GW-41': 'Gerbang tongkang GW-41', 'actor.PORT-04': 'Pelabuhan Kuala Enok', 'actor.BUYER-12': 'Pembeli luar negeri (Riau)', 'actor.INSP-15': 'Petugas penyuluh Pak Rudi',

  // login
  'auth.title': 'Masuk ke konsol', 'auth.sub': 'Akun demo. Kata sandi demo: demo123. Ini bukan autentikasi sungguhan; pilot memakai SSO.', 'auth.user': 'Nama pengguna', 'auth.pass': 'Kata sandi',
  'auth.signin': 'Masuk', 'auth.bad': 'Nama pengguna atau kata sandi salah', 'auth.accounts': 'Akun demo (klik untuk mengisi)', 'auth.logout': 'Keluar', 'auth.signedAs': 'Masuk sebagai {n}',
  'auth.last': 'Terakhir masuk: {t}', 'auth.need': 'Silakan masuk untuk membuka halaman ini.', 'auth.idle': 'Keluar otomatis karena tidak aktif.',
  'auth.role.admin': 'Administrator', 'auth.role.bappenas': 'Petugas Bappenas', 'auth.role.auditor': 'Auditor', 'auth.role.operator': 'Operator node', 'auth.role.buyer': 'Pembeli',
  'auth.name.admin': 'Admin Cartenz', 'auth.name.bappenas': 'Ibu Sari (Bappenas)', 'auth.name.auditor': 'Pak Dedi (Auditor BPOM)', 'auth.name.operator': 'Pak Rian (Operator node)', 'auth.name.buyer': 'Ms. Tan (Pembeli)',
  'auth.public': 'Halaman publik tanpa masuk: paspor lot dan pemindai pembeli.',

  // nodes
  'nodes.title': 'Aplikasi perangkat node', 'nodes.lead': 'Tampilan perangkat di desa, kendaraan, lab, gudang, dan pelabuhan. Semua terhubung ke rantai yang sama.',
  'nodes.village': 'Node desa', 'nodes.transport': 'Node transport', 'nodes.lab': 'Node lab', 'nodes.warehouse': 'Node gudang', 'nodes.port': 'Node pelabuhan',
  'nodes.village.d': 'Antrean sinkron, tautan keluar, dan kirim paket ke rantai.', 'nodes.transport.d': 'Suhu, GPS, dan segel pintu dari gerbang kendaraan.',
  'nodes.lab.d': 'Terima sampel, masukkan hasil uji, tanda tangani atestasi.', 'nodes.warehouse.d': 'Terima barang, periksa segel, kirim ke pengangkut.', 'nodes.port.d': 'Barang tiba, referensi bea cukai, rilis ke pembeli.',
  'nodes.open': 'Buka perangkat', 'nodes.region': 'Wilayah', 'nodes.device': 'Perangkat', 'nodes.empty': 'Tidak ada pekerjaan saat ini.',
  'vn.link': 'Tautan keluar', 'vn.queue': 'Antrean di node ini', 'vn.devices': 'Ponsel terdaftar', 'vn.send': 'Kirim paket ke rantai', 'vn.relay': 'Relai', 'vn.storage': 'Penyimpanan', 'vn.up': 'Aktif', 'vn.down': 'Mati', 'vn.toggle': 'Matikan / nyalakan node',
  'vn.pull': 'Ambil catatan dari ponsel', 'tn.wait': 'Menunggu serah terima tercatat di rantai.', 'vn.records': 'Catatan', 'vn.sent': 'Terkirim', 'vn.noqueue': 'Antrean kosong',
  'tn.title': 'Gerbang kendaraan', 'tn.trip': 'Perjalanan', 'tn.start': 'Mulai perjalanan', 'tn.none': 'Belum ada lot di pengangkut ini.', 'tn.temp': 'Suhu muatan', 'tn.seal': 'Segel pintu', 'tn.sealOk': 'Tertutup', 'tn.sealOpen': 'Terbuka',
  'tn.openDoor': 'Simulasi pintu terbuka', 'tn.cov': 'Sinyal', 'tn.covOk': 'Ada', 'tn.covGap': 'Tidak ada (data ditunda)', 'tn.readings': 'Pembacaan terakhir', 'tn.pending': 'Menunggu terkirim', 'tn.speed': 'Kecepatan',
  'ln.title': 'Penerimaan sampel', 'ln.queue': 'Menunggu uji', 'ln.sample': 'ID sampel', 'ln.moisture': 'Kadar air (%)', 'ln.afla': 'Aflatoksin (ppb)', 'ln.result': 'Hasil', 'ln.pass': 'Lulus', 'ln.retest': 'Uji ulang', 'ln.sign': 'Tanda tangani atestasi', 'ln.done': 'Atestasi terakhir', 'ln.limit': 'Batas: kadar air 8%, aflatoksin 10 ppb',
  'wn.title': 'Gudang', 'wn.stock': 'Stok di gudang', 'wn.dispatch': 'Kirim ke pengangkut', 'wn.carrier': 'Pengangkut', 'wn.seal': 'Segel', 'wn.check': 'Periksa segel',
  'pn.title': 'Pelabuhan dan bea cukai', 'pn.arrivals': 'Barang tiba', 'pn.customs': 'Referensi bea cukai', 'pn.container': 'Kontainer', 'pn.passport': 'Buka paspor', 'pn.trip': 'Lacak perjalanan',

  // trip + scan
  'trip.title': 'Lacak perjalanan: kebun ke pelabuhan', 'trip.lot': 'Lot', 'trip.play': 'Putar', 'trip.pause': 'Jeda', 'trip.speed': 'Kecepatan putar', 'trip.eta': 'Perkiraan tiba', 'trip.now': 'Posisi sekarang',
  'trip.where': 'Di mana barang ini?', 'trip.leg': 'Tahap', 'trip.km': '{a} dari {b} km', 'trip.atFarm': 'Di kebun', 'trip.in': 'Dalam perjalanan', 'trip.arrived': 'Tiba di pelabuhan', 'trip.planned': 'Rute rencana',
  'trip.done': 'Jejak yang sudah dilalui', 'trip.satellite': 'Satelit', 'trip.street': 'Peta jalan', 'trip.mode.truck': 'Truk', 'trip.mode.barge': 'Tongkang sungai',
  'trip.ev.gap': 'Sinyal hilang, data ditunda', 'trip.ev.door': 'Pintu dibuka sebentar (segel utuh)', 'trip.ev.stop': 'Berhenti di pos', 'trip.ev.back': 'Sinyal kembali, data terkirim',
  'trip.origin': 'Asal: kebun', 'scan.title': 'Pindai QR lot', 'scan.lead': 'Pembeli atau auditor memindai QR pada kemasan untuk melihat asal dan posisi barang.', 'scan.open': 'Buka paspor lot', 'scan.pick': 'Atau pilih lot contoh', 'scan.start': 'Mulai kamera', 'scan.bad': 'QR ini bukan lot Merah Putih Chain.',

  // data requests
  'dr.title': 'Permintaan data', 'dr.lead': 'Ambil data dari rantai blok, basis data SQL, atau MongoDB sesuai permintaan. Rantai adalah sumber kebenaran; basis data hanya indeks pencarian yang diperiksa ulang dengan hash.',
  'dr.source': 'Sumber', 'dr.src.chain': 'Rantai blok (langsung)', 'dr.src.sql': 'SQL (SQLite, RDBMS)', 'dr.src.mongo': 'MongoDB (kueri dokumen)', 'dr.query': 'Kueri', 'dr.preset': 'Contoh', 'dr.purpose': 'Tujuan permintaan',
  'dr.request': 'Ajukan permintaan', 'dr.status.pending': 'Menunggu persetujuan', 'dr.status.approved': 'Disetujui', 'dr.status.rejected': 'Ditolak', 'dr.approve': 'Setujui', 'dr.reject': 'Tolak', 'dr.run': 'Jalankan', 'dr.rows': '{n} baris',
  'dr.requests': 'Daftar permintaan', 'dr.result': 'Hasil', 'dr.json': 'Unduh JSON', 'dr.csv': 'Unduh CSV', 'dr.integrity': 'Pemeriksaan keutuhan terhadap rantai', 'dr.match': 'cocok', 'dr.mismatch': 'TIDAK cocok', 'dr.nocheck': 'tanpa id catatan',
  'dr.tamperDb': 'Ubah salinan basis data (simulasi DBA nakal)', 'dr.resync': 'Sinkron ulang dari rantai', 'dr.dbAltered': 'Salinan basis data telah diubah. Pemeriksaan keutuhan akan menandainya.',
  'dr.checked': '{n} catatan tercatat dibandingkan', 'dr.who': 'Pemohon', 'dr.needApprover': 'Hanya Bappenas atau admin yang dapat menyetujui.', 'dr.err': 'Kueri gagal: {m}', 'dr.loading': 'Memuat mesin basis data…', 'dr.tables': 'Tabel: lots, events, telemetry, actors. Koleksi: sama.',
  'dr.chain.note': 'Sumber rantai memeriksa tanda tangan, hash, bukti Merkle, dan segel blok pada setiap baris.', 'dr.verified': 'terverifikasi di rantai',

  // phone tools
  'pt.tab': 'Alat', 'pt.scan': 'Pindai pohon', 'pt.sat': 'Citra satelit', 'pt.walk': 'Jalan batas kebun', 'pt.photo': 'Foto dan GPS',
  'pt.scan.lead': 'Ambil foto pohon atau pilih contoh. Deteksi hama dan penyakit di bawah ini disimulasikan.', 'pt.scan.camera': 'Buka kamera', 'pt.scan.sample': 'Pakai contoh', 'pt.scan.analyze': 'Analisis', 'pt.scan.palms': 'Pohon terdeteksi', 'pt.scan.health': 'Sehat', 'pt.scan.pest': 'Terduga hama', 'pt.scan.disease': 'Terduga penyakit',
  'pt.scan.record': 'Catat inspeksi ke lot', 'pt.scan.nolot': 'Daftarkan kebun dulu agar inspeksi bisa dicatat.', 'pt.scan.sim': '(AI disimulasikan)', 'pt.scan.saved': 'Inspeksi dicatat dan ditandatangani.',
  'pt.sat.lead': 'Citra satelit kebun Anda. Lapisan kesehatan tanaman disimulasikan, bukan analitik satelit sungguhan.', 'pt.sat.ndvi': 'Indeks vegetasi (simulasi)', 'pt.sat.legend': 'Rendah → tinggi',
  'pt.walk.lead': 'Berjalan mengelilingi kebun lalu tandai titik batas. Di desktop, titik ditambah otomatis di sekitar lokasi.', 'pt.walk.add': 'Tandai titik di sini', 'pt.walk.demo': 'Jalan contoh', 'pt.walk.clear': 'Ulangi', 'pt.walk.points': '{n} titik', 'pt.walk.area': 'Luas: {a} ha', 'pt.walk.use': 'Pakai batas ini untuk kebun baru',
  'pt.photo.take': 'Ambil foto', 'pt.photo.meta': 'Foto ber-GPS dan cap waktu', 'pt.photo.hash': 'Hash foto', 'pt.photo.time': 'Waktu',

  // misc
  'nav.nodes': 'Aplikasi node', 'nav.trip': 'Lacak perjalanan', 'nav.scan': 'Pemindai pembeli', 'nav.dr': 'Permintaan data', 'nav.login': 'Masuk',
  'map.layers': 'Lapisan', 'map.street': 'Jalan', 'map.satellite': 'Satelit', 'map.ndvi': 'Kesehatan tanaman (simulasi)', 'map.plots': 'Kebun', 'map.nodes': 'Node jaringan', 'map.routes': 'Rute', 'map.parties': 'Pihak', 'map.region': 'Wilayah',
  'pp.where': 'Posisi dan jejak', 'pp.track': 'Lacak perjalanan penuh',
  'tour.auto': 'Tur memasukkan Anda dengan akun demo Bappenas.'
}

export const v2En = {
  'node.village4': 'Tanah Merah village (Riau)', 'region.sulut': 'North Sulawesi', 'region.riau': 'Riau (Indragiri Hilir)', 'region.all': 'All regions',
  'actor.COOP-21': 'Indragiri Farmers Cooperative', 'actor.FARMER-81': 'Member farmer (Bu Siti)', 'actor.FARMER-84': 'Farmer (Pak Joko)', 'actor.FARMER-87': 'Farmer (Bu Rahma)',
  'actor.COLL-41': "Pak Hendra's collector", 'actor.MILL-07': 'Indragiri Coconut Mill', 'actor.LAB-05': 'Pekanbaru quality lab', 'actor.WH-12': 'Tembilahan warehouse',
  'actor.CARR-41': 'Indragiri river barge', 'actor.GW-41': 'Barge gateway GW-41', 'actor.PORT-04': 'Kuala Enok port', 'actor.BUYER-12': 'Overseas buyer (Riau)', 'actor.INSP-15': 'Extension officer Pak Rudi',

  'auth.title': 'Sign in to the console', 'auth.sub': 'Demo accounts. Demo password: demo123. This is not real authentication; the pilot would use SSO.', 'auth.user': 'Username', 'auth.pass': 'Password',
  'auth.signin': 'Sign in', 'auth.bad': 'Wrong username or password', 'auth.accounts': 'Demo accounts (click to fill)', 'auth.logout': 'Sign out', 'auth.signedAs': 'Signed in as {n}',
  'auth.last': 'Last sign-in: {t}', 'auth.need': 'Please sign in to open this page.', 'auth.idle': 'Signed out automatically after a period of inactivity.',
  'auth.role.admin': 'Administrator', 'auth.role.bappenas': 'Bappenas officer', 'auth.role.auditor': 'Auditor', 'auth.role.operator': 'Node operator', 'auth.role.buyer': 'Buyer',
  'auth.name.admin': 'Cartenz Admin', 'auth.name.bappenas': 'Ms. Sari (Bappenas)', 'auth.name.auditor': 'Mr. Dedi (BPOM auditor)', 'auth.name.operator': 'Mr. Rian (Node operator)', 'auth.name.buyer': 'Ms. Tan (Buyer)',
  'auth.public': 'Public pages need no sign-in: the lot passport and the buyer scanner.',

  'nodes.title': 'Node device apps', 'nodes.lead': 'Device screens for the village, vehicle, lab, warehouse and port. All of them read and write the same chain.',
  'nodes.village': 'Village node', 'nodes.transport': 'Transport node', 'nodes.lab': 'Lab node', 'nodes.warehouse': 'Warehouse node', 'nodes.port': 'Port node',
  'nodes.village.d': 'Sync queue, backhaul link and sending the batch to the chain.', 'nodes.transport.d': 'Temperature, GPS and door seal from the vehicle gateway.',
  'nodes.lab.d': 'Receive samples, enter test results, sign the attestation.', 'nodes.warehouse.d': 'Receive goods, check the seal, hand over to the carrier.', 'nodes.port.d': 'Arrivals, customs reference, release to the buyer.',
  'nodes.open': 'Open device', 'nodes.region': 'Region', 'nodes.device': 'Device', 'nodes.empty': 'Nothing to do right now.',
  'vn.link': 'Backhaul link', 'vn.queue': 'Queue at this node', 'vn.devices': 'Registered phones', 'vn.send': 'Send batch to the chain', 'vn.relay': 'Relay', 'vn.storage': 'Storage', 'vn.up': 'Up', 'vn.down': 'Down', 'vn.toggle': 'Stop / start node',
  'vn.pull': 'Pull records from phones', 'tn.wait': 'Waiting for the handover to be recorded on the chain.', 'vn.records': 'Records', 'vn.sent': 'Sent', 'vn.noqueue': 'Queue is empty',
  'tn.title': 'Vehicle gateway', 'tn.trip': 'Trip', 'tn.start': 'Start trip', 'tn.none': 'No lot on this carrier yet.', 'tn.temp': 'Cargo temperature', 'tn.seal': 'Door seal', 'tn.sealOk': 'Closed', 'tn.sealOpen': 'Open',
  'tn.openDoor': 'Simulate door opening', 'tn.cov': 'Signal', 'tn.covOk': 'Available', 'tn.covGap': 'None (data held)', 'tn.readings': 'Latest readings', 'tn.pending': 'Waiting to send', 'tn.speed': 'Speed',
  'ln.title': 'Sample intake', 'ln.queue': 'Waiting for tests', 'ln.sample': 'Sample ID', 'ln.moisture': 'Moisture (%)', 'ln.afla': 'Aflatoxin (ppb)', 'ln.result': 'Result', 'ln.pass': 'Pass', 'ln.retest': 'Retest', 'ln.sign': 'Sign attestation', 'ln.done': 'Latest attestations', 'ln.limit': 'Limits: moisture 8%, aflatoxin 10 ppb',
  'wn.title': 'Warehouse', 'wn.stock': 'Stock in the warehouse', 'wn.dispatch': 'Dispatch to carrier', 'wn.carrier': 'Carrier', 'wn.seal': 'Seal', 'wn.check': 'Check seal',
  'pn.title': 'Port and customs', 'pn.arrivals': 'Arrivals', 'pn.customs': 'Customs reference', 'pn.container': 'Container', 'pn.passport': 'Open passport', 'pn.trip': 'Track trip',

  'trip.title': 'Track the trip: plot to port', 'trip.lot': 'Lot', 'trip.play': 'Play', 'trip.pause': 'Pause', 'trip.speed': 'Playback speed', 'trip.eta': 'Estimated arrival', 'trip.now': 'Position now',
  'trip.where': 'Where is this lot?', 'trip.leg': 'Leg', 'trip.km': '{a} of {b} km', 'trip.atFarm': 'At the farm', 'trip.in': 'On the way', 'trip.arrived': 'Arrived at the port', 'trip.planned': 'Planned route',
  'trip.done': 'Path travelled', 'trip.satellite': 'Satellite', 'trip.street': 'Street map', 'trip.mode.truck': 'Truck', 'trip.mode.barge': 'River barge',
  'trip.ev.gap': 'Signal lost, data held', 'trip.ev.door': 'Door opened briefly (seal intact)', 'trip.ev.stop': 'Stopped at checkpoint', 'trip.ev.back': 'Signal back, data sent',
  'trip.origin': 'Origin: plot', 'scan.title': 'Scan a lot QR', 'scan.lead': 'A buyer or auditor scans the QR on the package to see where the goods come from and where they are.', 'scan.open': 'Open the lot passport', 'scan.pick': 'Or pick a sample lot', 'scan.start': 'Start camera', 'scan.bad': 'This QR is not a Merah Putih Chain lot.',

  'dr.title': 'Data requests', 'dr.lead': 'Pull data from the blockchain, a SQL database or MongoDB on request. The chain is the source of truth; the databases are search indexes that are re-checked against it with hashes.',
  'dr.source': 'Source', 'dr.src.chain': 'Blockchain (direct)', 'dr.src.sql': 'SQL (SQLite, RDBMS)', 'dr.src.mongo': 'MongoDB (document queries)', 'dr.query': 'Query', 'dr.preset': 'Examples', 'dr.purpose': 'Purpose of the request',
  'dr.request': 'Submit request', 'dr.status.pending': 'Waiting for approval', 'dr.status.approved': 'Approved', 'dr.status.rejected': 'Rejected', 'dr.approve': 'Approve', 'dr.reject': 'Reject', 'dr.run': 'Run', 'dr.rows': '{n} rows',
  'dr.requests': 'Request list', 'dr.result': 'Result', 'dr.json': 'Download JSON', 'dr.csv': 'Download CSV', 'dr.integrity': 'Integrity check against the chain', 'dr.match': 'matches', 'dr.mismatch': 'does NOT match', 'dr.nocheck': 'no record id',
  'dr.tamperDb': 'Alter the database copy (simulate a rogue DBA)', 'dr.resync': 'Re-sync from the chain', 'dr.dbAltered': 'The database copy was altered. The integrity check will flag it.',
  'dr.checked': '{n} anchored records compared', 'dr.who': 'Requester', 'dr.needApprover': 'Only Bappenas or admin can approve.', 'dr.err': 'Query failed: {m}', 'dr.loading': 'Loading the database engine…', 'dr.tables': 'Tables: lots, events, telemetry, actors. Collections: the same.',
  'dr.chain.note': 'The chain source checks the signatures, hashes, Merkle proof and block seal of every row.', 'dr.verified': 'verified on chain',

  'pt.tab': 'Tools', 'pt.scan': 'Scan trees', 'pt.sat': 'Satellite imagery', 'pt.walk': 'Walk the plot boundary', 'pt.photo': 'Photo and GPS',
  'pt.scan.lead': 'Take a photo of the trees or pick a sample. The pest and disease detection below is simulated.', 'pt.scan.camera': 'Open camera', 'pt.scan.sample': 'Use a sample', 'pt.scan.analyze': 'Analyze', 'pt.scan.palms': 'Palms detected', 'pt.scan.health': 'Healthy', 'pt.scan.pest': 'Suspected pest', 'pt.scan.disease': 'Suspected disease',
  'pt.scan.record': 'Record inspection on the lot', 'pt.scan.nolot': 'Register a plot first so the inspection can be recorded.', 'pt.scan.sim': '(AI simulated)', 'pt.scan.saved': 'Inspection recorded and signed.',
  'pt.sat.lead': 'Satellite imagery of your plot. The plant-health layer is simulated, not real satellite analytics.', 'pt.sat.ndvi': 'Vegetation index (simulated)', 'pt.sat.legend': 'Low → high',
  'pt.walk.lead': 'Walk around the plot and mark the boundary points. On a desktop, points are added around the location automatically.', 'pt.walk.add': 'Mark a point here', 'pt.walk.demo': 'Sample walk', 'pt.walk.clear': 'Start over', 'pt.walk.points': '{n} points', 'pt.walk.area': 'Area: {a} ha', 'pt.walk.use': 'Use this boundary for a new plot',
  'pt.photo.take': 'Take a photo', 'pt.photo.meta': 'Photo with GPS and timestamp', 'pt.photo.hash': 'Photo hash', 'pt.photo.time': 'Time',

  'nav.nodes': 'Node apps', 'nav.trip': 'Track trip', 'nav.scan': 'Buyer scanner', 'nav.dr': 'Data requests', 'nav.login': 'Sign in',
  'map.layers': 'Layers', 'map.street': 'Street', 'map.satellite': 'Satellite', 'map.ndvi': 'Plant health (simulated)', 'map.plots': 'Plots', 'map.nodes': 'Network nodes', 'map.routes': 'Routes', 'map.parties': 'Parties', 'map.region': 'Region',
  'pp.where': 'Position and trail', 'pp.track': 'Track the full trip',
  'tour.auto': 'The tour signed you in with the demo Bappenas account.'
}
