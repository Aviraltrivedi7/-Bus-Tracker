# Timetable Extraction Notes

## Reviewed Sources

| Source | What was recoverable |
|---|---|
| **BusTiming_OfficialWebsiteofKanpurCityTransportServiceLtd_.pdf** | Multi-page official KCTSL timetable export. The readable pages show route names such as Naubasta–Roora, Naubasta–Ghatampur, Rawatpur–Vilhaur, Ghantaghar–Musanagar, Fazalganj–Akbarpur, Jaajmau–Raniya, Phoolbagh–Shivrajpur, Ramadevi–Shivrajpur, and Maati–Ghantaghar, along with set kilometers and first departure times. |
| **screencapture-scribd-document-422919984...pdf** | Visual capture of a Scribd document containing two PSIT/Pranveer Singh Group of Institutions bus routes with stop-by-stop lists and scheduled stop times. |
| **https://e-bus.kanpursmartcity.org/** | Publicly indexed Kanpur electric-bus route portal. Search snippets previously confirmed corridor codes such as KE1, KE1C, KE2, and KE4, but the portal itself timed out in-browser from the current environment. |

## PSIT Route Document — Recoverable Details

### Route 1

The document labels this as **Pranveer Singh Group of Institutions, NH-2 Bhauti, Kanpur — Bus Route No.1**. The stop list visible in the supplied PDF is: **KDA Chauraha; JK I & II (including Jajmau); Harjendra Nagar Chauraha; Rama Devi (including Ahirwa Police Chowki); Shyam Nagar (Dr. Virendra Swaroop School & Harihar Dham); Shyam Nagar By Pass (including Mangla Vihar & Koyala Nagar); Yashoda Nagar By Pass (including Kidwai Nagar Chauraha); Naubasta Thana Chauraha (including Naubasta Bamba); Damodar Nagar Petrol Pumps; Barra By Pass Chauraha (including Barra 2 & Sachan Guest House & Damodar); Priya Hospital & Barra Gaon (including Barra Vishva Bank); Kargil Petrol Pump (including Shastri Chowk & Dawat Restorent & Barra Pani Ki); Ambedkar Nagar (including Dabauli & Gujaini); PSIT**. The visible timing column shows approximate checkpoints from **7:45 AM** through **8:45 AM**.

### Route 2

The document labels this as **Pranveer Singh Group of Institutions, NH-2 Bhauti, Kanpur — Bus Route No.2**. The visible stops are: **LIC Building (including Meerpur Cantt. & Naurana Chauraha); Bara Chauraha; Parade Chauraha; Lal Imli Chauraha; Chunni Ganj Chauthaha; Rajeev Petrol Pumps; Company Bagh Chauraha; Rawatpur Railway Station (including Company Bagh & Azad Nagar); Geeta Nagar Crossing (including Hari Girl Hostel); 9 No. Crossing (including Kalyanpur & Nausheel Dham & IIT & Gurdev Cinema & ...); Anurag Hospital (including Sharda Nagar); Namak Factory Chauraha (including Brahm Dev Chauraha & Avas Vikas I & III rd); Gopala Tower; Double Pulla (including Neerksheer Chauraha & Devki Cinema); Vijay Nagar Galla Mandi Chauraha; Armapur Gate (including Armapur Estate); Panki MIG Chauraha; Bhatia Hotel Chauraha; PSIT**. The visible timing column runs from **7:45 AM** to **8:45 AM**.

## KCTSL Official Timetable — Recoverable Early Entries

The readable first pages list route-level services with assigned bus numbers and morning departures. Recoverable early services include: **Naubasta–Roora (5:30), Naubasta–Ghatampur (6:00, 6:30, 7:00, 7:30, 8:00, 9:00, 9:30), Rawatpur–Vilhaur (6:00, 6:30, 7:00, 7:30, 8:00, 8:30, 9:00, 9:30), Ghantaghar–Musanagar (6:00, 7:00, 8:00), Fazalganj–Akbarpur / Akbarpur Rura (6:00, 6:30, 7:00, 7:30, 14:00), Jaajmau–Raniya (6:00, 6:30, 7:00, 7:30), Phoolbagh–Shivrajpur (6:00, 6:30, 7:30, 14:30), Ramadevi–Shivrajpur (6:00, 6:30, 7:00, 7:30, 14:00, 14:30), Maati–Ghantaghar (7:30), Maati–Vilhaur (14:00), Vilhaur–Rawatpur (14:00, 14:30, 15:00), Ghatampur–Naubasta (8:30, 14:00, 14:30, 15:00)**.

## Live Portal Interaction — 12 August 2026

The public e-bus portal successfully loaded during the latest review and exposed these route labels: **KE1 Sanjeev Nagar–IIT; KE1C Ghanta Ghar–Bindki; KE2 Ghanta Ghar–Raniya; KE4 Jajmau–Bithoor; KE7 Ghanta Ghar–Rajaram Chauraha/Yashoda Nagar; KE10 Phoolbagh–Phoolbagh; KE6A Ghanta Ghar–Ghatampur; KE12 Bada Chauraha–Unnao Taxi Stand; KE15 Ramadevi–Panki Padav; KE14 Ahirwan Depot–Rawatpur Station; KE11 Ramadevi–Raniya; KE8 Sanjeev Nagar–Jahanabad; and KE16 Sanjeev Nagar–Ganga Bairaj**.

When KE1 was selected, the portal populated a public vehicle list. The observable list begins with **UP78GT3453, UP78GT3455, UP78GT3576, UP78GT3579, UP78GT3581, UP78GT3963, UP78GT3965, UP78GT3996, UP78GT4002, UP78GT4483, UP78GT4485, UP78GT4889, UP78GT4890, UP78GT4891, UP78GT4893, UP78GT3967, UP78HN4448, UP78HN4439, UP78HN4676, UP78HN4677, UP78HN6918, and UP78HN4679**. The route view also rendered bus markers across the Kanpur map. The exact public request format still needs inspection before it can be implemented safely.

## Data Quality Constraints

The official KCTSL PDF is text-extractable but long, so the remaining pages still need targeted ranged reads. The Scribd capture is image-based and only clearly reveals two route sheets. The electric-bus portal route codes are known from public indexing, but complete stop-by-stop data still needs either successful portal access or a stronger extractable source.
