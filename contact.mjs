export const contact = {
  whatsapp: "522282159353",
  email: "egm.work.xy@gmail.com",
  instagram: "https://www.instagram.com/_l.o.v.e.m.i_/",
  tiktok: "",
};

export function validPhone(value) {
  const phone = value.trim();
  const digits = phone.replace(/\D/g, "");
  return /^\+?[\d\s().-]+$/.test(phone) && digits.length >= 10 && digits.length <= 15;
}

export function composeLead({ name, phone, email, package: selected, message }) {
  const text = [
    "Hola, Emiliano. Quiero cotizar una página para mi negocio.",
    "",
    `Nombre: ${name.trim()}`,
    `WhatsApp: ${phone.trim()}`,
    `Correo: ${email.trim()}`,
    `Me interesa: ${selected}`,
    ...(message.trim() ? [`Sobre mi negocio: ${message.trim()}`] : []),
  ].join("\n");
  return { text, url: `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(text)}` };
}
