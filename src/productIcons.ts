// Decorative artwork, independent of the four analytics categories.
export function iconFor(name: string, kind: string) {
  if (kind !== "box") return kind;
  const n = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");
  const rules: [RegExp, keyof typeof icons][] = [
    [/saat|smartwatch|\bwatch\b/, "watch"],
    [/tablet|ipad|galaxy tab/, "tablet"],
    [/laptop|notebook|macbook|dizustu|bilgisayar/, "laptop"],
    [/parfum|perfume|cologne|eau de/, "perfume"],
    [/kamera|fotograf makinesi|instax|dslr|\bcanon\b|nikon/, "camera"],
    [/gamepad|oyun kolu|dualsense|xbox|playstation|konsol/, "game"],
    [/gozlu[kğg]|sunglasses|ray.ban/, "glasses"],
    [/kitap|roman\b|book\b|defter/, "book"],
    [/tisort|t.shirt|sweatshirt|gomlek|kazak|hoodie|forma/, "shirt"],
    [/kahve|coffee|kupa|mug|fincan/, "cup"],
    [
      /telefon|iphone|galaxy|redmi|xiaomi|smartphone|oppo|poco|pixel [0-9]/,
      "phone",
    ],
  ];
  return rules.find(([pattern]) => pattern.test(n))?.[1] ?? kind;
}
const display =
  '<path fill="#d6efff" d="M90 148Q121 93 167 108T204 93V218H90Z" opacity=".32"/>';
const lens =
  '<circle r="17" fill="url(#metal)"/><circle r="13" fill="#25405c"/><circle r="8" fill="#142d47"/><circle cx="-4" cy="-5" r="4" fill="#a5caee"/>';
export const icons = {
  phone: `<g transform="rotate(12 140 135)"><rect x="86" y="34" width="108" height="194" rx="22" fill="url(#metal)"/><rect x="92" y="34" width="102" height="190" rx="21" fill="url(#pad)" stroke="#dbedfa" stroke-width="2"/><rect x="98" y="41" width="88" height="77" rx="17" fill="#7296b6"/><g transform="translate(120 62)">${lens}</g><g transform="translate(120 97)">${lens}</g><g transform="translate(151 80)">${lens}</g><circle cx="174" cy="56" r="6" fill="#fff2d6"/><circle cx="174" cy="102" r="5" fill="#2e455a"/><path d="M103 136V198Q103 213 118 213" stroke="#dcedff" stroke-width="2" fill="none"/></g>`,
  tablet: `<g transform="rotate(10 140 136)"><rect x="68" y="39" width="145" height="194" rx="15" fill="#385371" stroke="url(#metal)" stroke-width="6"/><rect x="77" y="50" width="127" height="168" rx="9" fill="url(#pad)"/>${display}<circle cx="140" cy="45" r="2" fill="white"/><path d="M125 224H155" stroke="white" stroke-width="2"/></g>`,
  laptop:
    '<rect x="56" y="57" width="168" height="124" rx="10" fill="#38536c" stroke="url(#metal)" stroke-width="5"/><rect x="64" y="65" width="152" height="105" rx="5" fill="url(#pad)"/><path d="M64 148Q98 103 131 132T216 98V170H64Z" fill="#b6d8f3"/><path d="M56 179H224L247 204H33Z" fill="url(#metal)"/><path d="M33 204H247Q245 214 234 214H46Q35 214 33 204" fill="#577794"/><path d="M75 184H205L214 194H66Z" fill="#425970"/><path d="M119 199H161" stroke="white" stroke-width="3"/>',
  watch:
    '<rect x="104" y="26" width="72" height="218" rx="22" fill="url(#pad)"/><rect x="82" y="68" width="116" height="132" rx="34" fill="url(#metal)"/><rect x="89" y="75" width="102" height="118" rx="29" fill="#233c57"/><circle cx="140" cy="134" r="41" stroke="#7ddada" stroke-width="6" fill="none" stroke-dasharray="209 48"/><path d="M121 119L140 134L158 109" stroke="white" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="140" cy="134" r="5" fill="#f5c578"/><rect x="198" y="100" width="7" height="25" rx="3" fill="#7194ac"/>',
  camera:
    '<path d="M100 103L119 72H162L180 103" fill="#375979"/><rect x="69" y="84" width="29" height="17" rx="5" fill="url(#metal)"/><rect x="47" y="95" width="186" height="107" rx="20" fill="#37516c"/><rect x="47" y="94" width="186" height="34" rx="11" fill="url(#metal)"/><circle cx="210" cy="110" r="7" fill="#fde9bb"/><g transform="translate(144 146) scale(2.95)">' +
    lens +
    "</g>",
  shirt:
    '<path d="M110 54L70 73L37 127L79 149L91 127V215H189V127L201 149L243 127L210 73L170 54Q140 85 110 54" fill="url(#pad)" stroke="#6386a4" stroke-width="4"/><path d="M108 56Q140 102 172 56M98 205H182" stroke="#d8edff" stroke-width="6" fill="none"/><path d="M146 106H175V131L160 139L146 131Z" fill="#dceefa"/>',
  perfume:
    '<rect x="109" y="42" width="62" height="37" rx="8" fill="url(#metal)"/><rect x="117" y="79" width="46" height="22" fill="#d4ae7b"/><rect x="74" y="96" width="132" height="128" rx="25" fill="url(#l)" stroke="#7196b2" stroke-width="4"/><rect x="85" y="119" width="110" height="94" rx="17" fill="#d5b4c6"/><rect x="105" y="139" width="70" height="48" fill="#fff9ef"/><path d="M117 157H163M125 168H155" stroke="#9a8296" stroke-width="4"/>',
  cup: '<circle cx="202" cy="147" r="33" stroke="#6895bc" stroke-width="15" fill="none"/><path d="M55 99H201L185 195Q129 239 72 195Z" fill="url(#pad)"/><ellipse cx="128" cy="101" rx="68" ry="17" fill="#876755" stroke="#e9f7ff" stroke-width="7"/><path d="M107 71C81 54 124 49 103 30M150 71C124 54 167 49 146 30" stroke="#a5bfd4" stroke-width="7" fill="none" stroke-linecap="round"/>',
  book: '<g transform="rotate(13 140 140)"><rect x="67" y="53" width="146" height="174" rx="10" fill="#466487"/><rect x="72" y="196" width="135" height="23" rx="10" fill="#fff9ed"/><rect x="67" y="45" width="146" height="156" rx="8" fill="url(#pad)"/><path d="M87 45V201" stroke="#5a7697" stroke-width="6"/><path d="M107 87H190M107 103H165" stroke="white" stroke-width="7"/><path d="M168 197H186V236L177 226L168 236Z" fill="#d28f7d"/></g>',
  glasses:
    '<path d="M38 110L66 69H95M242 110L214 69H185M119 129Q140 110 161 129" stroke="#526c86" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M37 108H124Q132 192 75 186Q32 182 37 108M243 108H156Q148 192 205 186Q248 182 243 108" fill="url(#metal)" stroke="#344d61" stroke-width="7"/>',
  game: '<path d="M91 74Q50 66 36 178Q36 232 88 183L112 159H168L192 183Q244 232 244 178Q230 66 189 74Z" fill="url(#pad)" stroke="#587994" stroke-width="5"/><path d="M62 118H106M84 96V140" stroke="#355675" stroke-width="12"/><circle cx="184" cy="126" r="10" fill="#d4efff"/><circle cx="203" cy="107" r="10" fill="#f9be99"/><circle cx="140" cy="114" r="8" fill="#395575"/>',
};
