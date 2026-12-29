# Blog Agent: setup aur roz ka istemaal

## Ek baar ka setup (server par)

1. https://platform.claude.com par account banaiye, Billing mein credits daaliye, aur API key banaiye. Key kisi ko chat ya email mein mat bhejiye.
2. Server par file kholiye: `nano /opt/prowexa/.env`
3. `ANTHROPIC_API_KEY=` ke aage apni key paste karke save kijiye (Ctrl+O, Enter, Ctrl+X).
4. Naya setting chalu kijiye: `cd /opt/prowexa && docker compose up -d app`
5. Test draft: `docker compose exec app node server.mjs --blog-dry-run`. Isme asli API ka kharcha hota hai, par kuch publish nahi hota aur email nahi aata.
6. https://www.prowexa.com/admin -> **Blog Agent** -> **Settings**: product facts padhiye aur poore kijiye, phir **Write drafts automatically** on karke save kijiye.

## Roz ka kaam

1. Draft bante hi `ADMIN_EMAILS` wale email par link aata hai.
2. Link kholiye aur admin login kijiye.
3. "Check before publishing" aur "The agent needs these facts" padhiye.
4. **Approve & publish**, **Reject**, **Edit**, ya **Request changes** mein note likhiye.

Approve kiye bina kuch bhi live nahi hota. Galti se draft shuru ho jaye to **Cancel** dabaiye; tab tak ka kharcha lagta hai.

## Settings

- **Focus**: sirf Dairy, sirf course/internship, sirf billing, ya teeno ka mix.
- **Trending keywords**: Google Trends se copy karke daaliye. Khaali bhi chhod sakte hain.
- **Facts**: agent product ke baare mein sirf yahi likh sakta hai. Jitne sahi facts, utna achha blog.
- **Monthly budget**: itna kharch hote hi naye drafts ruk jaate hain.

Shuruaati values `config/blog-agent.ts` mein hain; admin mein save ki hui values unse upar hain.

## Developer ke liye

- `npm run blog:dry-run`: local `.env` se ek asli draft.
- `npm run blog:test`: nakli Claude aur nakli email ke saath poora test. Tareeka `scripts/test-blog-agent.mjs` ke upar likha hai.
