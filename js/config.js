/* ============================================================
   PULSO · Configuración de Supabase
   ------------------------------------------------------------
   1. Ve a tu proyecto de Supabase → Settings → API Keys
   2. Copia la "Publishable key" (empieza con sb_publishable_)
   3. Pégala donde dice PEGA_AQUI_TU_PUBLISHABLE_KEY
   4. Guarda y sube a GitHub
   ============================================================ */

(function (raiz) {
  "use strict";

  // === CONFIGURACIÓN ===
  var SUPABASE_URL = "https://ufrazwtbgctmekchuztj.supabase.co";
  var SUPABASE_KEY = "sb_publishable_05_vPOPUyynOF723cDIGMQ_QdRsbtPD";
  var MODO = "supabase";

  raiz.PULSO_CONFIG = {
    url: SUPABASE_URL,
    key: SUPABASE_KEY,
    modo: MODO,
    listo: function () {
      return this.modo === "supabase" && this.key.indexOf("PEGA_AQUI") === -1;
    }
  };

})(typeof window !== "undefined" ? window : global);
