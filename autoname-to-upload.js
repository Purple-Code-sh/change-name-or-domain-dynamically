(() => {
  const start = () => {
    const PH_DOMAIN = "[CHANGE_DOMAIN]";
    const PH_NAME = "[CHANGE_NAME]";

    // Obtiene dominio "registrable" y brand desde location.hostname
    function getBrandFromHostname(hostname) {
      const host = hostname.toLowerCase().replace(/^www\./, "");

      // Casos especiales: localhost, IPs, IPv6
      if (
        host === "localhost" ||
        /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || // IPv4
        /^\[.*\]$/.test(host) // IPv6 con corchetes
      ) {
        return { domain: host, brand: host, registrable: host };
      }

      const parts = host.split(".");
      if (parts.length < 2)
        return { domain: host, brand: host, registrable: host };

      // ccTLDs / SLD comunes (amplía esta lista si lo necesitas)
      const sldCcTlds = new Set([
        "co.uk",
        "org.uk",
        "gov.uk",
        "ac.uk",
        "com.au",
        "net.au",
        "org.au",
        "com.mx",
        "org.mx",
        "gob.mx",
        "edu.mx",
        "com.ar",
        "com.br",
        "com.co",
        "com.cl",
        "com.pe",
        "com.ve",
      ]);

      const last = parts[parts.length - 1];
      const penult = parts[parts.length - 2];
      const maybeSld = `${penult}.${last}`;
      let registrable, brand;

      if (sldCcTlds.has(maybeSld) && parts.length >= 3) {
        // foo.co.uk  -> registrable: foo.co.uk, brand: foo
        registrable = `${parts[parts.length - 3]}.${maybeSld}`;
        brand = parts[parts.length - 3];
      } else {
        // foo.com / foo.es / foo.dev -> registrable: foo.tld, brand: foo
        registrable = `${penult}.${last}`;
        brand = penult;
      }

      return { domain: host, brand, registrable };
    }

    function titleCasePreservingSeparators(s) {
      if (!s) return s;
      return s
        .toLocaleLowerCase()
        .replace(
          /(^|[-_.\s])([a-záéíóúñü])/gi,
          (_, sep, ch) => sep + ch.toLocaleUpperCase()
        );
    }

    const { domain, brand } = getBrandFromHostname(location.hostname);
    const brandCap = titleCasePreservingSeparators(brand);

    function replaceInTextNode(node, placeholder, value) {
      if (
        node.nodeType === Node.TEXT_NODE &&
        node.nodeValue &&
        node.nodeValue.includes(placeholder)
      ) {
        node.nodeValue = node.nodeValue.split(placeholder).join(value);
      }
    }

    function replaceInAttributes(el, placeholder, value) {
      if (el.nodeType !== Node.ELEMENT_NODE) return;
      for (const attr of el.attributes || []) {
        const v = attr.value;
        if (typeof v === "string" && v.includes(placeholder)) {
          el.setAttribute(attr.name, v.split(placeholder).join(value));
        }
      }
    }

    function processNodeDeep(node) {
      if (!node) return;

      if (node.nodeType === Node.ELEMENT_NODE) {
        const tag = node.tagName?.toLowerCase();
        if (tag === "script" || tag === "style") return;
        replaceInAttributes(node, PH_DOMAIN, domain);
        replaceInAttributes(node, PH_NAME, brandCap);
      }

      if (node.nodeType === Node.TEXT_NODE) {
        replaceInTextNode(node, PH_DOMAIN, domain);
        replaceInTextNode(node, PH_NAME, brandCap);
        return;
      }

      node.childNodes.forEach(processNodeDeep);
    }

    // Ejecuta un barrido único sobre todo el documento
    processNodeDeep(document.documentElement);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
