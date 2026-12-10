-- Pertanyaan room tidak boleh memakai "aku": penanyanya tidak jelas. Ganti teks seed lama di tempat.
-- Embedding lama dipertahankan karena topiknya sama.
update public.questions set text = v.new_text
from (values
  ('Kebiasaan kecil aku apa yang diam-diam bikin kamu gemes?', 'Kebiasaan kecil pasanganmu yang mana yang diam-diam bikin kamu gemes?'),
  ('Kalau besok kita libur seharian tanpa HP, kamu mau ngapain bareng aku?', 'Kalau besok kita libur seharian tanpa HP, kamu mau kita ngapain?'),
  ('Momen pertama kali kamu sadar kamu suka sama aku itu kapan sih?', 'Momen pertama kali kamu sadar kamu suka sama pasanganmu itu kapan sih?'),
  ('Kesan pertama kamu ke aku apa yang ternyata salah banget?', 'Kesan pertamamu soal pasanganmu yang ternyata salah banget apa?'),
  ('Hal apa yang bikin kamu ngerasa paling dimengerti sama aku?', 'Hal apa yang bikin kamu ngerasa paling dimengerti di hubungan ini?'),
  ('Ada nggak hal yang pengin kamu bilang ke aku tapi selama ini ragu buat ngomong?', 'Ada nggak hal yang pengin kamu omongin di hubungan ini tapi selama ini masih ragu?'),
  ('Kalau harus kasih nama panggilan baru buat aku, kamu bakal kasih apa?', 'Kalau harus kasih nama panggilan baru buat pasanganmu, kamu bakal kasih apa?'),
  ('Bagian mana dari dirimu yang paling susah kamu tunjukin ke aku, dan kenapa?', 'Bagian mana dari dirimu yang paling susah kamu tunjukin ke pasanganmu, dan kenapa?'),
  ('Hal apa yang pernah aku lakuin yang bikin kamu ngerasa bener-bener diperhatiin?', 'Hal apa yang pernah pasanganmu lakuin yang bikin kamu ngerasa bener-bener diperhatiin?'),
  ('Gimana cara aku bisa jadi tempat pulang yang lebih nyaman buat kamu?', 'Gimana caranya hubungan ini bisa jadi tempat pulang yang lebih nyaman buat kamu?'),
  ('Apa bahasa cinta kamu, dan gimana aku bisa lebih peka ke itu?', 'Apa bahasa cinta kamu, dan gimana caranya pasanganmu bisa lebih peka soal itu?'),
  ('Kalau harus milih antara karier impian dan tinggal dekat aku, kamu bakal milih apa?', 'Kalau harus milih antara karier impian dan tinggal dekat pasanganmu, kamu bakal milih apa?'),
  ('Tantangan seru apa yang pengin kamu coba bareng aku tahun depan?', 'Tantangan seru apa yang pengin kita coba bareng tahun depan?'),
  ('Kalau aku lagi ngambek, jurus apa yang paling ampuh bikin aku luluh?', 'Kalau pasanganmu lagi ngambek, jurus apa yang paling ampuh bikin dia luluh?'),
  ('Kalau kamu harus ngajak aku kencan dengan budget 50 ribu, kamu ajak ke mana?', 'Kalau kamu harus ngajak gebetan kencan dengan budget 50 ribu, kamu ajak ke mana?')
) as v(old_text, new_text)
where questions.text = v.old_text
  and not exists (select 1 from public.questions x where x.text = v.new_text);

-- Sisa teks lama (kalau seed sudah dijalankan duluan, baris barunya sudah ada).
delete from public.questions where source = 'seed' and text in (
  'Kebiasaan kecil aku apa yang diam-diam bikin kamu gemes?',
  'Kalau besok kita libur seharian tanpa HP, kamu mau ngapain bareng aku?',
  'Momen pertama kali kamu sadar kamu suka sama aku itu kapan sih?',
  'Kesan pertama kamu ke aku apa yang ternyata salah banget?',
  'Hal apa yang bikin kamu ngerasa paling dimengerti sama aku?',
  'Ada nggak hal yang pengin kamu bilang ke aku tapi selama ini ragu buat ngomong?',
  'Kalau harus kasih nama panggilan baru buat aku, kamu bakal kasih apa?',
  'Bagian mana dari dirimu yang paling susah kamu tunjukin ke aku, dan kenapa?',
  'Hal apa yang pernah aku lakuin yang bikin kamu ngerasa bener-bener diperhatiin?',
  'Gimana cara aku bisa jadi tempat pulang yang lebih nyaman buat kamu?',
  'Apa bahasa cinta kamu, dan gimana aku bisa lebih peka ke itu?',
  'Kalau harus milih antara karier impian dan tinggal dekat aku, kamu bakal milih apa?',
  'Tantangan seru apa yang pengin kamu coba bareng aku tahun depan?',
  'Kalau aku lagi ngambek, jurus apa yang paling ampuh bikin aku luluh?',
  'Kalau kamu harus ngajak aku kencan dengan budget 50 ribu, kamu ajak ke mana?'
);

-- Pertanyaan buatan AI yang terlanjur memakai kata ganti orang pertama.
delete from public.questions where source = 'ai' and text ~* '\y(aku|gue|gua|gw|saya)\y';
