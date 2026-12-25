# RBX Wear order system: lagane ka tareeqa

Is ke baad customer "Send order" dabayega to order seedha aap ke paas aayega: Google Sheet mein nayi line, aur email mein poori details product ki picture ke saath. Yeh sab us Google account mein rahega jis se aap setup karenge, is liye client ka account istemal karein.

1. https://sheets.new kholein aur sheet ka naam "RBX Wear orders" rakhein.
2. Upar **Extensions > Apps Script** kholein. Jo code likha ho mita dein, aur `Code.gs` ka poora code paste kar ke save karein.
3. Upar list mein `setup` chunein aur **Run** dabayein. Google ijazat maangega, de dein. Aap ko ek test email aani chahiye.
4. **Deploy > New deployment > Web app** chunein:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. **Deploy** dabayein aur jo Web app URL mile (`/exec` par khatam hota hai) copy kar lein.
6. `main.js` ke shuru mein `const ORDER_URL = "";` ke andar woh URL paste karein. Website ka domain mil jaye to `const SITE = "";` mein likh dein.
7. Website se ek test order bhejein. Sheet aur email dono check karein.

Yaad rakhein:
- Total customer ke browser se aata hai. Payment maangne se pehle price list se mila lein.
- Aam Gmail account se rozana takreeban 100 emails ja sakti hain. Us se zyada orders Sheet mein phir bhi aate rahenge.
- Code badlein to **Deploy > Manage deployments > Edit > New version** karna zaroori hai.
