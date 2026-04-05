--
-- PostgreSQL database dump
--

\restrict Fe0tBWjGcegUhV8lVU1nB3qvd4OYsVbvULEZnYLPoHDtz0TJRpTJq1Dg3LNYcn6

-- Dumped from database version 16.11 (Ubuntu 16.11-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.11 (Ubuntu 16.11-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: shopuser
--

-- *not* creating schema, since initdb creates it


ALTER SCHEMA public OWNER TO shopuser;

--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: shopuser
--

COMMENT ON SCHEMA public IS '';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Category; Type: TABLE; Schema: public; Owner: shopuser
--

CREATE TABLE public."Category" (
    id text NOT NULL,
    title text NOT NULL,
    description text,
    image text,
    "isArchived" boolean DEFAULT false NOT NULL
);


ALTER TABLE public."Category" OWNER TO shopuser;

--
-- Name: Media; Type: TABLE; Schema: public; Owner: shopuser
--

CREATE TABLE public."Media" (
    id text NOT NULL,
    filename text,
    "mimeType" text,
    bucket text,
    size integer,
    key text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."Media" OWNER TO shopuser;

--
-- Name: Order; Type: TABLE; Schema: public; Owner: shopuser
--

CREATE TABLE public."Order" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "productId" text NOT NULL,
    amount double precision NOT NULL,
    details text NOT NULL,
    "paymentId" text,
    "paymentStatus" text DEFAULT 'pending'::text NOT NULL,
    "paymentUrl" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."Order" OWNER TO shopuser;

--
-- Name: Product; Type: TABLE; Schema: public; Owner: shopuser
--

CREATE TABLE public."Product" (
    id text NOT NULL,
    title text NOT NULL,
    description text,
    image text,
    "categoryId" text
);


ALTER TABLE public."Product" OWNER TO shopuser;

--
-- Name: ProductOption; Type: TABLE; Schema: public; Owner: shopuser
--

CREATE TABLE public."ProductOption" (
    id text NOT NULL,
    label text NOT NULL,
    price double precision NOT NULL,
    type text DEFAULT 'FIXED'::text NOT NULL,
    "minQuantity" double precision DEFAULT 1 NOT NULL,
    "productId" text NOT NULL
);


ALTER TABLE public."ProductOption" OWNER TO shopuser;

--
-- Name: User; Type: TABLE; Schema: public; Owner: shopuser
--

CREATE TABLE public."User" (
    id text NOT NULL,
    "telegramId" bigint NOT NULL,
    username text,
    "firstName" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."User" OWNER TO shopuser;

--
-- Data for Name: Category; Type: TABLE DATA; Schema: public; Owner: shopuser
--

COPY public."Category" (id, title, description, image, "isArchived") FROM stdin;
6f0fd677-7ea7-49a7-845c-27979d87c227	⭐ Sky High Farm & Posh ⭐	\N	http://46.249.99.187:3000/uploads/avalble.JPG	f
45ad5777-5b61-4980-ab1f-4f3864d6c2fc	⭐ SOLVENTLESS COLLECTION ⭐	Premium Ice-Water Extracted • Cold-Cured • Lab Verified  	http://46.249.99.187:3000/uploads/Live-Rosin.webp	f
\.


--
-- Data for Name: Media; Type: TABLE DATA; Schema: public; Owner: shopuser
--

COPY public."Media" (id, filename, "mimeType", bucket, size, key, "createdAt", "updatedAt") FROM stdin;
9f80134d-759c-428e-83c9-27a6ee820dc9	avalble.JPG	image/jpeg	public/uploads	379041	avalble.JPG	2026-02-11 23:05:43.888	2026-02-11 23:05:43.893
fe4cc90f-d548-404c-97ad-a1df4deb5fa4	\N	\N	\N	\N	\N	2026-02-12 07:26:50.443	2026-02-12 07:26:50.443
08d9d191-6663-4293-a00d-9c5333aec096	Live-Rosin.webp	image/webp	public/uploads	40732	Live-Rosin.webp	2026-02-12 07:31:30.276	2026-02-12 07:31:30.281
\.


--
-- Data for Name: Order; Type: TABLE DATA; Schema: public; Owner: shopuser
--

COPY public."Order" (id, "userId", "productId", amount, details, "paymentId", "paymentStatus", "paymentUrl", "createdAt") FROM stdin;
edf9a351-8147-4c40-9c1e-f629adbe77dd	a28a5746-4420-4334-a786-9f55a088e6a3	a4d59838-4b22-4177-b4c2-3b7790e909ad	5000	🧊 FRESH FROZEN HASH   ( Washed 45–72µ — $10 / g  ) - x500	4546066752	pending	https://nowpayments.io/payment/?iid=4546066752	2026-02-11 13:31:43.903
2b9b4d05-31e3-4278-bfa7-398e8599bf98	a28a5746-4420-4334-a786-9f55a088e6a3	a4d59838-4b22-4177-b4c2-3b7790e909ad	150	5g/jars 150$ (Fixed)	6361017660	pending	https://nowpayments.io/payment/?iid=6361017660	2026-02-11 13:31:58.719
e44308de-8331-40fd-a706-26f694564ed1	ede7725e-d61a-4e0f-bcc7-041ebd902234	1a17eaae-3f8e-450c-ad48-0e77b8cbe313	2800	💎 LIVE ROSIN – PRESSED 15µ   (73–159µ Wash → 15µ Press — $28 / g) - x100	5647528898	pending	https://nowpayments.io/payment/?iid=5647528898	2026-02-11 16:09:21.902
d288e477-442f-4a65-84e9-9c92af0a53b2	ede7725e-d61a-4e0f-bcc7-041ebd902234	eb5805cb-2170-4988-b25d-fea05f3f6ee6	26635	💎 LIVE ROSIN – PRESSED 5µ (Ultra Refined) (90–120µ Wash → 5µ Press — $35 / g) - x761	5160442078	pending	https://nowpayments.io/payment/?iid=5160442078	2026-02-11 16:09:43.096
f032378a-35ee-4b44-9986-8942abf6fff7	ede7725e-d61a-4e0f-bcc7-041ebd902234	c779c12f-9260-411c-b7be-062fbf5968c1	70	2g/jars 70$ (Fixed)	5241124723	pending	https://nowpayments.io/payment/?iid=5241124723	2026-02-11 16:10:58.368
46cb0ca5-7e4e-4225-8bce-76bbab1f5b81	ede7725e-d61a-4e0f-bcc7-041ebd902234	eb5805cb-2170-4988-b25d-fea05f3f6ee6	7500	💎 LIVE ROSIN – PRESSED 5µ (Ultra Refined) (45–72µ Wash → 5µ Press — $25 / g) - x300	4817968801	pending	https://nowpayments.io/payment/?iid=4817968801	2026-02-11 16:19:01.124
cc8c7baa-8179-40d6-9b7f-ce96d017dd60	a28a5746-4420-4334-a786-9f55a088e6a3	1a17eaae-3f8e-450c-ad48-0e77b8cbe313	70	2g/jars 70$ (Fixed)	5296450996	pending	https://nowpayments.io/payment/?iid=5296450996	2026-02-11 16:38:04.886
67e1d8be-3d4e-4268-b895-b3514808df66	a28a5746-4420-4334-a786-9f55a088e6a3	1a17eaae-3f8e-450c-ad48-0e77b8cbe313	19600	💎 LIVE ROSIN – PRESSED 15µ   (73–159µ Wash → 15µ Press — $28 / g) - x700	6043564946	pending	https://nowpayments.io/payment/?iid=6043564946	2026-02-11 16:40:31.324
612e35f8-0c3f-4ba1-9462-5ca782bc4b25	ede7725e-d61a-4e0f-bcc7-041ebd902234	1a17eaae-3f8e-450c-ad48-0e77b8cbe313	150	5g/jars 150$ (Fixed)	5359995164	pending	https://nowpayments.io/payment/?iid=5359995164	2026-02-11 16:52:00.261
ddcd52ba-8c5d-45b9-9245-7015453a6b94	a28a5746-4420-4334-a786-9f55a088e6a3	eb5805cb-2170-4988-b25d-fea05f3f6ee6	70	2g/jars 70$ (Fixed)	5237927926	pending	https://nowpayments.io/payment/?iid=5237927926	2026-02-11 16:54:41.546
12713b65-e808-4a5c-8a5f-cad9cc670b31	a28a5746-4420-4334-a786-9f55a088e6a3	a4d59838-4b22-4177-b4c2-3b7790e909ad	111100	🧊 FRESH FROZEN HASH   (• Washed 90–120µ — $20 / g ) - x5555	4991051398	pending	https://nowpayments.io/payment/?iid=4991051398	2026-02-11 17:05:21.194
6b6426eb-e8c3-4b9b-9b8b-7263c7e2c992	a28a5746-4420-4334-a786-9f55a088e6a3	eb5805cb-2170-4988-b25d-fea05f3f6ee6	70	2g/jars 70$ (Fixed)	4871947540	pending	https://nowpayments.io/payment/?iid=4871947540	2026-02-11 17:07:03.499
f3837bb4-9656-431f-b177-129d9e594e4c	ede7725e-d61a-4e0f-bcc7-041ebd902234	6322ba1c-89d8-4a7e-b92e-af67bfbcd808	150	5g/jars 150$ (Fixed)	6295764799	pending	https://nowpayments.io/payment/?iid=6295764799	2026-02-12 07:39:16.177
05fd9b8c-7841-48dd-9a2a-14c27c019dda	ede7725e-d61a-4e0f-bcc7-041ebd902234	1a17eaae-3f8e-450c-ad48-0e77b8cbe313	252000	💎 LIVE ROSIN – PRESSED 15µ   (73–159µ Wash → 15µ Press — $28 / g) - x9000	4746297335	pending	https://nowpayments.io/payment/?iid=4746297335	2026-02-12 07:40:24.538
8b3eaa48-3269-41e6-b4c5-5566e444c48f	ede7725e-d61a-4e0f-bcc7-041ebd902234	6322ba1c-89d8-4a7e-b92e-af67bfbcd808	70	2g/jars 70$ (Fixed)	5840103717	pending	https://nowpayments.io/payment/?iid=5840103717	2026-02-12 08:28:29.463
500d893d-a7be-4763-b053-b9f6ad51a5aa	ede7725e-d61a-4e0f-bcc7-041ebd902234	1a17eaae-3f8e-450c-ad48-0e77b8cbe313	19600	💎 LIVE ROSIN – PRESSED 15µ   (73–159µ Wash → 15µ Press — $28 / g) - x700	4895530646	pending	https://nowpayments.io/payment/?iid=4895530646	2026-02-12 08:28:49.919
08b1d649-754e-4424-9041-a5052268fa69	ede7725e-d61a-4e0f-bcc7-041ebd902234	eb5805cb-2170-4988-b25d-fea05f3f6ee6	17525	💎 LIVE ROSIN – PRESSED 5µ (Ultra Refined) (45–72µ Wash → 5µ Press — $25 / g) - x701	4562549736	pending	https://nowpayments.io/payment/?iid=4562549736	2026-02-12 08:39:33.154
\.


--
-- Data for Name: Product; Type: TABLE DATA; Schema: public; Owner: shopuser
--

COPY public."Product" (id, title, description, image, "categoryId") FROM stdin;
a4d59838-4b22-4177-b4c2-3b7790e909ad	🧊 FRESH FROZEN HASH  	Ice-water extracted from freshly frozen material to preserve maximum terpene content and full-spectrum expression. Known for its rich aroma, smooth texture, and true-to-plant flavor profile.	\N	45ad5777-5b61-4980-ab1f-4f3864d6c2fc
c779c12f-9260-411c-b7be-062fbf5968c1	💎 LIVE ROSIN – PRESSED 25µ	Pressed through a 25-micron filter for a balanced combination of yield and purity. Offers strong flavor, clean texture, and solid potency—an ideal choice for quality-focused consumers.	\N	45ad5777-5b61-4980-ab1f-4f3864d6c2fc
1a17eaae-3f8e-450c-ad48-0e77b8cbe313	💎 LIVE ROSIN – PRESSED 15µ  	Refined through a 15-micron press for enhanced purity and smoother consistency. Delivers a cleaner melt, brighter terpene profile, and elevated overall experience	\N	45ad5777-5b61-4980-ab1f-4f3864d6c2fc
eb5805cb-2170-4988-b25d-fea05f3f6ee6	💎 LIVE ROSIN – PRESSED 5µ (Ultra Refined)	Ultra-refined using a 5-micron filter for maximum purity and premium quality. Features a silky texture, exceptionally clean melt, and highly expressive terpene profile for top-tier markets	\N	45ad5777-5b61-4980-ab1f-4f3864d6c2fc
6322ba1c-89d8-4a7e-b92e-af67bfbcd808	💎 Platinum Pavé	Elegant dessert gas expression 🍮 layered with creamy sweetness 🧁 and refined aromatic depth ✨.	\N	6f0fd677-7ea7-49a7-845c-27979d87c227
\.


--
-- Data for Name: ProductOption; Type: TABLE DATA; Schema: public; Owner: shopuser
--

COPY public."ProductOption" (id, label, price, type, "minQuantity", "productId") FROM stdin;
1d9a738d-96bf-4fc3-bb02-378fa132b915	2g/jars 70$	70	FIXED	1	a4d59838-4b22-4177-b4c2-3b7790e909ad
42b9966d-09a3-46b1-bda6-38522bfa0a75	5g/jars 150$	150	FIXED	0	a4d59838-4b22-4177-b4c2-3b7790e909ad
b696d858-f956-43cf-bdac-ddca83436f39	 Washed 45–72µ — $10 / g  	10	UNIT	100	a4d59838-4b22-4177-b4c2-3b7790e909ad
d9f6fff1-4c16-4b8b-bd79-59e0f06d5e2b	Washed 73–159µ — $15 / g  	15	UNIT	100	a4d59838-4b22-4177-b4c2-3b7790e909ad
792fc992-8cd9-4041-9c89-0344ff333d1d	• Washed 90–120µ — $20 / g 	20	UNIT	100	a4d59838-4b22-4177-b4c2-3b7790e909ad
00ff623b-5b96-4383-ad56-90f38c74194e	 45–72µ Wash → 25µ Press — $15 / g  	15	UNIT	100	c779c12f-9260-411c-b7be-062fbf5968c1
d91617c8-8263-46de-aa19-c39b1542789d	73–159µ Wash → 25µ Press — $20 / g	20	UNIT	100	c779c12f-9260-411c-b7be-062fbf5968c1
5b1db382-b3d6-4ed1-acf4-47d503745230	90–120µ Wash → 25µ Press — $25 / g	25	UNIT	100	c779c12f-9260-411c-b7be-062fbf5968c1
a9463a41-ff86-4e49-aac0-2ac24dfe683e	2g/jars 70$	70	FIXED	0	c779c12f-9260-411c-b7be-062fbf5968c1
fedb6209-5812-4b39-9a9d-3d07b66f061f	5g/jars 150$	150	FIXED	0	c779c12f-9260-411c-b7be-062fbf5968c1
51cec6b3-9f02-47dd-b226-cd4f33f25359	45–72µ Wash → 15µ Press — $23 / g	23	UNIT	100	1a17eaae-3f8e-450c-ad48-0e77b8cbe313
476fe4a9-c33e-440a-a1e2-65792602078d	73–159µ Wash → 15µ Press — $28 / g	28	UNIT	100	1a17eaae-3f8e-450c-ad48-0e77b8cbe313
923c9afd-b51b-444a-bb04-7db8cceb5913	90–120µ Wash → 15µ Press — $33 / g	33	UNIT	100	1a17eaae-3f8e-450c-ad48-0e77b8cbe313
2d600e8e-a6e3-47bd-98a1-50e2e562e8aa	2g/jars 70$	70	FIXED	1	1a17eaae-3f8e-450c-ad48-0e77b8cbe313
dce55bb3-5795-4bc4-8288-64bfb78b8a10	5g/jars 150$	150	FIXED	1	1a17eaae-3f8e-450c-ad48-0e77b8cbe313
b6a0c211-b086-4993-a871-153d7e446c3d	45–72µ Wash → 5µ Press — $25 / g	25	UNIT	100	eb5805cb-2170-4988-b25d-fea05f3f6ee6
80e7461f-95f7-4c66-85f7-7372bc0a31bb	73–159µ Wash → 5µ Press — $30 / g	30	UNIT	100	eb5805cb-2170-4988-b25d-fea05f3f6ee6
4d4d08ec-9308-482a-a962-2cec668508ac	90–120µ Wash → 5µ Press — $35 / g	35	UNIT	100	eb5805cb-2170-4988-b25d-fea05f3f6ee6
e77e594a-7bc2-4fff-a9e4-24f02a6cadd5	2g/jars 70$	70	FIXED	1	eb5805cb-2170-4988-b25d-fea05f3f6ee6
efc012be-0441-4b39-8b5a-7183835f5e23	5g/jars 150$	150	FIXED	1	eb5805cb-2170-4988-b25d-fea05f3f6ee6
f553ed69-796b-4919-a990-ebc7a4116411	2g/jars 70$	70	FIXED	1	6322ba1c-89d8-4a7e-b92e-af67bfbcd808
b5c73bf9-6131-496b-8f15-32498d0e5db4	5g/jars 150$	150	FIXED	1	6322ba1c-89d8-4a7e-b92e-af67bfbcd808
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: shopuser
--

COPY public."User" (id, "telegramId", username, "firstName", "createdAt") FROM stdin;
f747adba-4544-49c7-8a69-ade105c35f5d	7902951731	PoshRosin	Posh	2026-02-18 06:58:50.462
a28a5746-4420-4334-a786-9f55a088e6a3	5442849636	saeeddezha5	saeed	2026-02-11 13:28:35.957
ede7725e-d61a-4e0f-bcc7-041ebd902234	7871447323	echovote	echovote	2026-02-11 15:50:30.835
\.


--
-- Name: Category Category_pkey; Type: CONSTRAINT; Schema: public; Owner: shopuser
--

ALTER TABLE ONLY public."Category"
    ADD CONSTRAINT "Category_pkey" PRIMARY KEY (id);


--
-- Name: Media Media_pkey; Type: CONSTRAINT; Schema: public; Owner: shopuser
--

ALTER TABLE ONLY public."Media"
    ADD CONSTRAINT "Media_pkey" PRIMARY KEY (id);


--
-- Name: Order Order_pkey; Type: CONSTRAINT; Schema: public; Owner: shopuser
--

ALTER TABLE ONLY public."Order"
    ADD CONSTRAINT "Order_pkey" PRIMARY KEY (id);


--
-- Name: ProductOption ProductOption_pkey; Type: CONSTRAINT; Schema: public; Owner: shopuser
--

ALTER TABLE ONLY public."ProductOption"
    ADD CONSTRAINT "ProductOption_pkey" PRIMARY KEY (id);


--
-- Name: Product Product_pkey; Type: CONSTRAINT; Schema: public; Owner: shopuser
--

ALTER TABLE ONLY public."Product"
    ADD CONSTRAINT "Product_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: shopuser
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: User_telegramId_key; Type: INDEX; Schema: public; Owner: shopuser
--

CREATE UNIQUE INDEX "User_telegramId_key" ON public."User" USING btree ("telegramId");


--
-- Name: Order Order_productId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: shopuser
--

ALTER TABLE ONLY public."Order"
    ADD CONSTRAINT "Order_productId_fkey" FOREIGN KEY ("productId") REFERENCES public."Product"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Order Order_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: shopuser
--

ALTER TABLE ONLY public."Order"
    ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ProductOption ProductOption_productId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: shopuser
--

ALTER TABLE ONLY public."ProductOption"
    ADD CONSTRAINT "ProductOption_productId_fkey" FOREIGN KEY ("productId") REFERENCES public."Product"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Product Product_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: shopuser
--

ALTER TABLE ONLY public."Product"
    ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public."Category"(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: shopuser
--

REVOKE USAGE ON SCHEMA public FROM PUBLIC;


--
-- PostgreSQL database dump complete
--

\unrestrict Fe0tBWjGcegUhV8lVU1nB3qvd4OYsVbvULEZnYLPoHDtz0TJRpTJq1Dg3LNYcn6

