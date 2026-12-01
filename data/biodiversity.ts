export type Species = { no: number; local: string; scientific: string; range: string };

// Konten ini mengikuti materi yang diberikan. Kolom yang belum tersedia sengaja dibiarkan.
export const flora: Species[] = [
  { no: 1, local: "Damar Mata Kucing", scientific: "Shorea javanica", range: "Sumatera dan Jawa Tengah" },
  { no: 2, local: "Data menyusul", scientific: "-", range: "-" },
  { no: 3, local: "Tabu", scientific: "-", range: "-" },
  { no: 4, local: "Jaha", scientific: "Terminalia bellirica", range: "Jawa Barat, Jambi, Lampung" },
  { no: 5, local: "Lahu", scientific: "-", range: "-" },
  { no: 6, local: "Waru Gunung", scientific: "Hibiscus similis", range: "Jawa, Sumatra, Kalimantan, Sulawesi, Nusa Tenggara" },
  { no: 7, local: "Kerbang", scientific: "Artocarpus elastica", range: "Jawa Timur, Jawa Barat, Kalimantan Barat, Kalimantan Timur, Sumatera Barat, Lampung, NTB" },
  { no: 8, local: "Beringin Daun Kecil", scientific: "Ficus microcarpa", range: "Jawa, Sumatra, Kalimantan, Sulawesi" },
  { no: 9, local: "Kemiri", scientific: "Aleurites moluccana", range: "Irian Jaya, Sumatera Utara, Jawa, Aceh, Kalimantan, Sulawesi, NTT" },
  { no: 10, local: "Kerinjing", scientific: "Bischofia javanica", range: "Sumatra, Jawa, Kalimantan, Sulawesi, Nusa Tenggara, Maluku, Papua" },
  { no: 11, local: "Kayu Getah", scientific: "-", range: "-" },
  { no: 12, local: "Jelatang Pohon", scientific: "Dendrocnide stimulans", range: "China selatan, Taiwan, Hainan, Indonesia" },
  { no: 13, local: "Bayur", scientific: "Pterospermum javanicum", range: "Sumatra, Jawa, Kalimantan, Papua" },
  { no: 14, local: "Kayu Manis", scientific: "Cinnamomum verum", range: "Jambi dan Sumatera Barat" },
  { no: 15, local: "Kahyang", scientific: "-", range: "-" },
  { no: 16, local: "Kluih", scientific: "Artocarpus camansi", range: "Jawa, Sumatra, Kalimantan, Sulawesi, Maluku, Papua" },
  { no: 17, local: "Petai", scientific: "Parkia speciosa", range: "Riau, Sumatera Barat, Jambi" },
  { no: 18, local: "Pinang", scientific: "Areca catechu L.", range: "Terutama Jambi, Riau, Aceh, Kalimantan, Papua" },
  { no: 19, local: "Pala", scientific: "Myristica fragrans", range: "Kepulauan Banda dan Maluku" },
  { no: 20, local: "Jengkol", scientific: "Archidendron pauciflorum", range: "Sumatra Utara, Jawa Barat, Jawa Tengah, Kalimantan Barat" },
  { no: 21, local: "Melinjo", scientific: "Gnetum gnemon L.", range: "Sulawesi, Maluku, Papua, Nusa Tenggara" },
  { no: 22, local: "Aren", scientific: "Arenga pinnata", range: "Sumatra, Jawa, Kalimantan, Sulawesi, Papua" },
  { no: 23, local: "Cengkeh", scientific: "Syzygium aromaticum", range: "Maluku Tenggara, Maluku Tengah, Maluku Barat Daya, Buru, Buru Selatan, Seram Bagian Barat, Seram Bagian Timur, Ambon, Tual" },
  { no: 24, local: "Durian", scientific: "Durio zibethinus", range: "Jawa Timur, Jawa Tengah, Jawa Barat, Banten, Sumatera Utara, Sumatera Barat, Kalimantan Selatan, Sulawesi Selatan, Sumatera Selatan" },
];

export const fauna: Species[] = [
  { no: 1, local: "Cucak Kutilang", scientific: "Pycnonotus aurigaster", range: "Sumatera, Jawa, Bali, Sulawesi, Kalimantan, Nusa Tenggara, Maluku" },
  { no: 2, local: "Cucak Kuning", scientific: "Pycnonotus melanicterus", range: "Sumatera, Jawa, Bali" },
  { no: 3, local: "Lutung Kelabu", scientific: "Trachypithecus cristatus", range: "Sumatera, Kalimantan, Jawa, Kepulauan Natuna" },
  { no: 4, local: "Siamang Sumatera", scientific: "Symphalangus syndactylus", range: "Aceh, Sumatera Barat, Sumatera Utara, Bengkulu, Lampung" },
  { no: 5, local: "Kaki Seribu", scientific: "Trigoniulus corallinus", range: "Sumatera Selatan, Lampung, Jawa, Jakarta, Banten, Kalimantan, Bali, NTB, NTT, Maluku, Sulawesi" },
  { no: 6, local: "Cecak Batu Rajabasa", scientific: "Cnemaspis rajabasa", range: "Gunung Rajabasa, Lampung Selatan" },
  { no: 7, local: "Percil Gadjahmadai", scientific: "Microhyla gadjahmadai", range: "Bengkulu, Jambi, Lampung, Sumatera Selatan" },
  { no: 8, local: "Katak Gembong", scientific: "Limnonectes blythii", range: "Aceh, Sumatera Utara, Sumatera Barat, Riau, Jambi, Sumatera Selatan, Bengkulu, Lampung, Kalimantan" },
  { no: 9, local: "Kongkang Kolam Jawa", scientific: "Hylarana chalconota", range: "Sumatera Barat, Sumatera Selatan, Lampung, Jawa, Bali, Kalimantan" },
  { no: 10, local: "Kongkang Jangkrik", scientific: "Hylarana nicobariensis", range: "Aceh, Sumatera, Riau, Kepulauan Riau, Bengkulu, Lampung, Jawa, Bali, Kalimantan" },
  { no: 11, local: "Tupai", scientific: "Tupaia ferruginea", range: "Kepulauan Riau, Sumatera, Bangka Belitung, Lampung, Kalimantan" },
];

export const products = [
  { name: "Madu Laeviceps", price: "Rp 100.000", image: "Madu Laeviceps" },
  { name: "Madu Thoracica", price: "Rp 150.000", image: "Madu Thoracica" },
  { name: "Madu Itama", price: "Rp 100.000", image: "Madu Itama" },
  { name: "Propolis", price: "[ISI NANTI: harga]", image: "Foto propolis" },
  { name: "Miniatur Rumah Adat Sarang Lebah", price: "[ISI NANTI: harga]", image: "Foto miniatur rumah adat" },
];
