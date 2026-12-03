# Guía de traducción a otros idiomas (pt, fr, de, tr, id)

Sigue **todas** las reglas de `GUIA_TRADUCCION.md` (marcado idéntico, espacios de los bordes idénticos, fragmentos de
código sin tocar, nombres propios sin traducir). Diferencias:

- Cada entrada trae `k` (el fragmento original en castellano, que es la clave), `en` (su traducción al inglés, como
  referencia; puede faltar) y `ctx` (la línea de código de la que sale).
- Traduce desde el castellano, usando el inglés para entender el sentido.
- **Tono:** juego para móvil, cercano. Habla al jugador de tú.
  - Portugués de Brasil: «você».
  - Francés: «tu».
  - Alemán: «du».
  - Turco: «sen».
  - Indonesio: «kamu».
- **Importes:** como en castellano, con el formato del idioma (pt «1.500 €», fr «1 500 €», de «1.500 €», tr «1.500 €»,
  id «1.500 €»). El código formatea casi todos; no cambies cifras.
- **Ordinales:** no hace falta tocarlos (si un fragmento empieza por «º», el montaje lo adapta).
- **Nombres:** de juego y de liga traducidos con naturalidad. Ligas: Regional / Tercera / Segunda / Primera, como en
  el país del idioma o de forma genérica.
- **Salida:** array JSON con las traducciones en el **mismo orden** que el lote.
