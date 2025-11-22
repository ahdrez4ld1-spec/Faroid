function calculateInheritance() {
    // --- LANGKAH 0: VALIDASI INPUT ---
    const totalHarta = parseFloat(document.getElementById('totalHarta').value);
    if (isNaN(totalHarta) || totalHarta <= 0) {
        alert('Masukkan total harta yang valid (angka positif)!');
        return;
    }

    // --- LANGKAH 1: KUMPULKAN DATA AHLI WARIS ---
    const heirs = {
        suami: document.getElementById('suami').checked ? 1 : 0,
        istri: parseInt(document.getElementById('istri').value) || 0,
        ayah: document.getElementById('ayah').checked ? 1 : 0,
        ibu: document.getElementById('ibu').checked ? 1 : 0,
        anak_lk: parseInt(document.getElementById('anak_lk').value) || 0,
        anak_pr: parseInt(document.getElementById('anak_pr').value) || 0,
        kakek: document.getElementById('kakek').checked ? 1 : 0,
        nenek: document.getElementById('nenek').checked ? 1 : 0,
        saudara_lk_kandung: parseInt(document.getElementById('saudara_lk_kandung').value) || 0,
        saudara_pr_kandung: parseInt(document.getElementById('saudara_pr_kandung').value) || 0,
    };
    
    const totalHeirsCount = Object.values(heirs).reduce((sum, count) => sum + count, 0);
    if (totalHeirsCount === 0) {
        alert('Pilih setidaknya satu ahli waris!');
        return;
    }
    
    // Untuk debugging: Tampilkan objek heirs di console browser
    console.log("Data Ahli Waris yang Diproses:", heirs);

    // --- FUNGSI BANTUAN UNTUK MENGHITUNG KPK ---
    const kpk = (a, b) => (a * b) / fpb(a, b);
    const fpb = (a, b) => { while (b) { let temp = b; b = a % b; a = temp; } return a; };
    
    // --- LANGKAH 2: TENTUKAN BAGIAN AHLI WARIS (ASHABUL FURUD) ---
    let shares = {}; 
    let ashobah = []; 
    let penyebutUtama = 1;

    if (heirs.suami > 0) {
        if (heirs.anak_lk > 0 || heirs.anak_pr > 0) {
            shares.suami = { bagian: 1/4, jumlah: heirs.suami, keterangan: "1/4, karena ada anak/cucu." };
        } else {
            shares.suami = { bagian: 1/2, jumlah: heirs.suami, keterangan: "1/2, karena tidak ada anak/cucu." };
        }
    }

    if (heirs.istri > 0) {
        if (heirs.anak_lk > 0 || heirs.anak_pr > 0) {
            shares.istri = { bagian: 1/8, jumlah: heirs.istri, keterangan: "1/8 (dibagi rata), karena ada anak/cucu." };
        } else {
            shares.istri = { bagian: 1/4, jumlah: heirs.istri, keterangan: "1/4 (dibagi rata), karena tidak ada anak/cucu." };
        }
    }

    if (heirs.ayah > 0) {
        if (heirs.anak_lk > 0 || heirs.anak_pr > 0) {
            shares.ayah = { bagian: 1/6, jumlah: 1, keterangan: "1/6, karena ada anak." };
        } else {
            ashobah.push({ jenis: 'ayah', jumlah: 1, keterangan: "Sisa harta (Ashabah), sebagai kerabat laki-laki terdekat." });
        }
    }

    if (heirs.ibu > 0) {
        let dapat_1_3 = (heirs.anak_lk === 0 && heirs.anak_pr === 0 && heirs.ayah === 0 && (heirs.saudara_lk_kandung + heirs.saudara_pr_kandung < 2));
        if (dapat_1_3) {
            shares.ibu = { bagian: 1/3, jumlah: 1, keterangan: "1/3, karena tidak ada anak, ayah, dan jumlah saudara < 2." };
        } else {
            shares.ibu = { bagian: 1/6, jumlah: 1, keterangan: "1/6, karena ada anak atau ayah atau minimal 2 saudara." };
        }
    }
    
    if (heirs.anak_lk > 0 || heirs.anak_pr > 0) {
        if (heirs.anak_lk === 0 && heirs.anak_pr === 1) {
            shares.anak_pr = { bagian: 1/2, jumlah: 1, keterangan: "1/2, anak perempuan tunggal tanpa saudara laki-laki." };
        } else if (heirs.anak_lk === 0 && heirs.anak_pr >= 2) {
            shares.anak_pr = { bagian: 2/3, jumlah: heirs.anak_pr, keterangan: "2/3, dua anak perempuan atau lebih tanpa saudara laki-laki." };
        } else {
            ashobah.push({ jenis: 'anak_lk', jumlah: heirs.anak_lk, keterangan: "Sisa harta (Ashabah)." });
            if (heirs.anak_pr > 0) {
                ashobah.push({ jenis: 'anak_pr', jumlah: heirs.anak_pr, keterangan: "Sisa harta (Ashabah)." });
            }
        }
    }

    // --- LANGKAH 3: HITUNG TOTAL BAGIAN DAN PENYEBUT (KPK) ---
    let totalPembilang = 0;
    for (const heir in shares) {
        const bagian = shares[heir].bagian;
        const penyebutBagian = bagian.toString().split('/')[1] || 1;
        penyebutUtama = kpk(penyebutUtama, penyebutBagian);
    }

    for (const heir in shares) {
        const bagian = shares[heir].bagian;
        const pembilang = bagian.toString().split('/')[0];
        totalPembilang += pembilang * (penyebutUtama / (bagian.toString().split('/')[1] || 1));
    }

    // --- LANGKAH 4: CEK 'AUL ATAU RADD ---
    let sisaBagian = penyebutUtama - totalPembilang;
    let isAul = totalPembilang > penyebutUtama;
    let isRadd = (totalPembilang < penyebutUtama && ashobah.length === 0);
    let notes = [];

    if (isAul) {
        notes.push('Kasus <strong>\'Aul</strong>: Total bagian melebihi harta. Bagian akan dikurangi secara proporsional.');
        penyebutUtama = totalPembilang;
        sisaBagian = 0;
    } else if (isRadd) {
        notes.push('Kasus <strong>Radd</strong>: Ada sisa harta dan tidak ada Ashabah. Sisa harta dikembalikan ke Ashabul Furud secara proporsional.');
    }

    // --- LANGKAH 5: TAMPILKAN HASIL ---
    const resultsContainer = document.getElementById('results-container');
    resultsContainer.innerHTML = '';

    const tampilkanHasil = (nama, bagianDesimal, jumlah, hartaPerOrang, keterangan) => {
        const resultItem = document.createElement('div');
        resultItem.className = 'result-item';
        const label = jumlah > 1 ? `${nama} (${jumlah} orang)` : nama;
        resultItem.innerHTML = `
            <div>
                <span class="result-heir">${label.toUpperCase()}</span>
                <small class="text-muted d-block mt-1">${keterangan}</small>
            </div>
            <span class="result-share">${(bagianDesimal * 100).toFixed(2)}% (Rp. ${hartaPerOrang.toLocaleString('id-ID')} / orang)</span>
        `;
        resultsContainer.appendChild(resultItem);
    };

    // Tampilkan Ashabul Furud
    for (const heir in shares) {
        const shareInfo = shares[heir];
        let pembilang = shareInfo.bagian.toString().split('/')[0];
        let penyebutAsli = shareInfo.bagian.toString().split('/')[1] || 1;
        
        let finalPembilang = pembilang * (penyebutUtama / penyebutAsli);
        let bagianDesimal = finalPembilang / penyebutUtama;
        let hartaTotal = bagianDesimal * totalHarta;

        if (isRadd) {
            const proporsiBagian = finalPembilang / totalPembilang;
            finalPembilang += sisaBagian * proporsiBagian;
            bagianDesimal = finalPembilang / penyebutUtama;
            hartaTotal = bagianDesimal * totalHarta;
        }
        
        const hartaPerOrang = hartaTotal / shareInfo.jumlah;
        tampilkanHasil(heir.replace('_', ' '), bagianDesimal, shareInfo.jumlah, hartaPerOrang, shareInfo.keterangan);
    }

    // Tampilkan Ashabah
    if (ashobah.length > 0) {
        let totalUnitBagian = 0;
        ashobah.forEach(group => {
            if (group.jenis.includes('lk')) totalUnitBagian += group.jumlah * 2;
            if (group.jenis.includes('pr')) totalUnitBagian += group.jumlah * 1;
        });

        ashobah.forEach(group => {
            let bagianPerOrang = 0;
            if (group.jenis.includes('lk')) bagianPerOrang = 2;
            if (group.jenis.includes('pr')) bagianPerOrang = 1;

            const finalPembilang = (bagianPerOrang / totalUnitBagian) * sisaBagian;
            const bagianDesimal = finalPembilang / penyebutUtama;
            const hartaPerOrang = (bagianDesimal * totalHarta);
            
            let keteranganAshobah = group.keterangan + " (bagian laki-laki = 2x bagian perempuan).";
            tampilkanHasil(group.jenis.replace('_', ' '), bagianDesimal, group.jumlah, hartaPerOrang, keteranganAshobah);
        });
    }
    
    // Tampilkan catatan
    const notesContainer = document.getElementById('notes-container');
    if(notes.length > 0) {
        notesContainer.innerHTML = notes.join('<br>');
        notesContainer.style.display = 'block';
    } else {
        notesContainer.style.display = 'none';
    }

    document.getElementById('calculation-results').style.display = 'block';
}