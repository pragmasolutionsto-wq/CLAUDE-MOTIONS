"""Copione di DOPODOMANI. Ogni riga: (id, voce, testo per la voce, testo per i sottotitoli o None se identico, pausa dopo in secondi)
Voci: A = conduttrice, B = inviato. Le righe sono raggruppate per scena."""
SCENE = [
 ("titoli", 0.9, 0.5, [
  ("t0","A","Sono le venti del trentuno dicembre duemilaventisette. Buonasera.","Sono le 20 del 31 dicembre 2027. Buonasera.",0.35),
  ("t1","A","L'anno più caldo mai misurato.",None,0.3),
  ("t2","A","Una tregua che nessuno chiama pace.",None,0.3),
  ("t3","A","Un italiano ai comandi, in orbita.",None,0.3),
  ("t4","A","E sei minuti di buio, in pieno giorno.","E 6 minuti di buio, in pieno giorno.",0.5),
  ("t5","A","Questo è Dopodomani: il telegiornale di un anno che non è ancora successo.",None,0.1),
 ]),
 ("sigla", 6.0, 0.0, []),
 ("regole", 0.5, 0.5, [
  ("r1","B","Prima, le regole. Quando leggete: in agenda, la data è già nel calendario.","Prima, le regole. Quando leggete «in agenda», la data è già nel calendario.",0.25),
  ("r2","B","Previsione: il numero ha una fonte.","«Previsione»: il numero ha una fonte.",0.25),
  ("r3","B","Scenario: è un'ipotesi nostra. Plausibile, ma potrebbe non accadere mai.","«Scenario»: è un'ipotesi nostra. Plausibile, ma potrebbe non accadere mai.",0.3),
 ]),
 ("gennaio", 0.9, 0.5, [
  ("ge1","A","Gennaio. L'anno comincia con una poltrona vuota. Alle Nazioni Unite il mandato di Guterres è finito, e sul nome del successore non c'è accordo.",None,0.2),
  ("ge2","A","Per due mesi guida una reggente, Catherine Pollard. Non succedeva dal millenovecentosessantuno.","Per due mesi guida una reggente, Catherine Pollard. Non succedeva dal 1961.",0.35),
  ("ge3","B","A Washington si insedia un Congresso a maggioranza democratica: per Trump comincia la metà difficile del mandato.",None,0.25),
  ("ge4","B","E l'Europa comincia a chiudere la porta al gas liquido russo.",None,0.3),
 ]),
 ("febbraio", 0.9, 0.5, [
  ("fe1","B","Febbraio. A Gaza è attesa la forza internazionale di stabilizzazione. Il compito è disarmare Hamas. E senza disarmo, per Israele, la ricostruzione non parte.",None,0.25),
  ("fe2","B","Nel nostro scenario la forza entra da Rafah. Ma a fine anno le gru sono ancora poche.",None,0.3),
 ]),
 ("marzo", 0.9, 0.5, [
  ("ma1","A","Marzo porta una buona notizia. Il dieci, l'agenzia americana del farmaco decide su una terapia che corregge il DNA direttamente dentro il corpo. Una sola infusione.","Marzo porta una buona notizia. Il 10, l'agenzia americana del farmaco decide su una terapia che corregge il DNA direttamente dentro il corpo. Una sola infusione.",0.25),
  ("ma2","A","Il ventotto giugno tocca alla terapia su misura contro il melanoma, costruita sul tumore di ogni singolo paziente.","Il 28 giugno tocca alla terapia su misura contro il melanoma, costruita sul tumore di ogni singolo paziente.",0.25),
  ("ma3","A","Nel nostro scenario, arrivano due sì.",None,0.5),
 ]),
 ("aprile", 0.9, 0.5, [
  ("ap1","B","Aprile. La Francia sceglie il dopo Macron: primo turno l'undici, ballottaggio il venticinque.","Aprile. La Francia sceglie il dopo Macron: primo turno l'11, ballottaggio il 25.",0.25),
  ("ap2","B","È il primo voto di una catena. Spagna, entro agosto. Polonia, in autunno. Italia, entro il ventidue dicembre. Quasi metà degli europei, in un anno solo.","È il primo voto di una catena. Spagna, entro agosto. Polonia, in autunno. Italia, entro il 22 dicembre. Quasi metà degli europei, in un anno solo.",0.35),
  ("ap3","A","Chi ha vinto? Non ve lo diciamo. I voti li conta chi scrutina, non chi immagina.",None,0.4),
 ]),
 ("maggio", 0.9, 0.5, [
  ("mg1","A","Maggio. Lo stretto di Hormuz. Prima della guerra con l'Iran, da qui passava un quinto del petrolio del mondo.",None,0.25),
  ("mg2","B","Per il duemilaventisette Goldman Sachs vede il greggio a ottantotto dollari di media. Nel nostro scenario, in primavera si apre un corridoio garantito dall'Oman. Il prezzo scende, ma non torna quello di prima.","Per il 2027 Goldman Sachs vede il greggio a 88 dollari di media. Nel nostro scenario, in primavera si apre un corridoio garantito dall'Oman. Il prezzo scende, ma non torna quello di prima.",0.35),
  ("mg3","A","In Italia si sente alla cassa. L'Ocse prevede prezzi su del quattro virgola due per cento, e una crescita dello zero virgola sei.","In Italia si sente alla cassa. L'Ocse prevede prezzi su del 4,2 per cento, e una crescita dello 0,6.",0.25),
  ("mg4","A","Tradotto: a parità di stipendio, il carrello è più leggero.",None,0.4),
 ]),
 ("giugno", 0.9, 0.5, [
  ("gi1","B","Giugno. Luca Parmitano, da Paternò, è il pilota di Artemis tre. Non si scende sulla Luna: in orbita terrestre si prova l'aggancio con i veicoli che ci porteranno laggiù.","Giugno. Luca Parmitano, da Paternò, è il pilota di Artemis III. Non si scende sulla Luna: in orbita terrestre si prova l'aggancio con i veicoli che ci porteranno laggiù.",0.3),
  ("gi2","B","Nel nostro scenario si parte in estate, e l'aggancio riesce. Il prossimo volo punta al suolo lunare.",None,0.5),
 ]),
 ("luglio", 0.9, 0.5, [
  ("lu1","A","Luglio è azzurro. In Brasile la nazionale femminile gioca il terzo Mondiale di fila. E il dieci, a Napoli, parte la Coppa America di vela: mai assegnata prima in Italia.","Luglio è azzurro. In Brasile la nazionale femminile gioca il terzo Mondiale di fila. E il 10, a Napoli, parte la Coppa America di vela: mai assegnata prima in Italia.",0.35),
  ("lu2","B","Segnatevi quella data. Lo stesso dieci luglio, in tutta l'Unione, scatta lo stop ai pagamenti in contanti sopra i diecimila euro.","Segnatevi quella data. Lo stesso 10 luglio, in tutta l'Unione, scatta lo stop ai pagamenti in contanti sopra i 10.000 euro.",0.25),
  ("lu3","B","E lo stesso dieci luglio scade la tregua sui dazi tra Stati Uniti e Cina.","E lo stesso 10 luglio scade la tregua sui dazi tra Stati Uniti e Cina.",0.35),
 ]),
 ("taiwan", 0.9, 0.5, [
  ("ta1","B","Primo agosto. L'esercito cinese compie cento anni. È la data cerchiata in rosso da chi teme un attacco a Taiwan.","1° agosto. L'esercito cinese compie cento anni. È la data cerchiata in rosso da chi teme un attacco a Taiwan.",0.25),
  ("ta2","B","Per l'intelligence americana l'invasione è improbabile. Nel nostro scenario arrivano manovre, navi ispezionate, nervi tesi. Non lo sbarco.",None,0.5),
 ]),
 ("eclissi", 1.2, 1.2, [
  ("ec1","A","Il giorno dopo, alle undici e quattordici, a Lampedusa si abbassa la luce. L'ombra della Luna attraversa il Mediterraneo, e copre il Sole al novantanove virgola otto per cento.","Il giorno dopo, alle 11:14, a Lampedusa si abbassa la luce. L'ombra della Luna attraversa il Mediterraneo, e copre il Sole al 99,8 per cento.",0.5),
  ("ec2","A","A Luxor, in Egitto, il buio è totale. Dura più di sei minuti. E per sei minuti, guardano tutti dalla stessa parte.","A Luxor, in Egitto, il buio è totale. Dura più di 6 minuti. E per 6 minuti, guardano tutti dalla stessa parte.",0.6),
 ]),
 ("caldo", 0.9, 0.5, [
  ("ca1","A","Ma agosto è anche il caldo. Per il Met Office britannico questo è, con ogni probabilità, l'anno più caldo mai registrato: un grado e settanta sopra l'era preindustriale.","Ma agosto è anche il caldo. Per il Met Office britannico questo è, con ogni probabilità, l'anno più caldo mai registrato: +1,70 °C sull'era preindustriale.",0.25),
  ("ca2","A","Nel nostro scenario la Sicilia torna a sfiorare i quarantanove gradi, e il Po si attraversa a piedi.","Nel nostro scenario la Sicilia torna a sfiorare i 49 gradi, e il Po si attraversa a piedi.",0.3),
  ("ca3","B","In Sudan la siccità si somma alla guerra. L'anno era cominciato con diciannove milioni e mezzo di persone senza cibo a sufficienza.","In Sudan la siccità si somma alla guerra. L'anno era cominciato con 19,5 milioni di persone senza cibo a sufficienza.",0.5),
 ]),
 ("ottobre", 0.9, 0.5, [
  ("ot1","B","Ottobre. L'intelligenza artificiale presenta il conto. Gli investimenti corrono verso i millequattrocento miliardi di dollari l'anno.","Ottobre. L'intelligenza artificiale presenta il conto. Gli investimenti corrono verso i 1.400 miliardi di dollari l'anno.",0.25),
  ("ot2","B","Nel nostro scenario la Borsa si spaventa: meno venti per cento, in sei settimane. Poi rimbalza. Ma il primo impiego, quello dei ventenni, non torna.","Nel nostro scenario la Borsa si spaventa: meno 20 per cento, in sei settimane. Poi rimbalza. Ma il primo impiego, quello dei ventenni, non torna.",0.35),
  ("ot3","A","Nelle fabbriche arrivano i robot umanoidi. A casa, per ora, la lavatrice la carichiamo ancora noi.",None,0.5),
 ]),
 ("novembre", 0.9, 0.6, [
  ("no1","A","Novembre. Nel nostro scenario le armi tacciono lungo il fronte ucraino, dopo più di cinque anni di guerra. Nessuno firma la pace. Si firma una linea.",None,0.4),
  ("no2","B","La realtà da cui siamo partiti è più dura. A fine duemilaventisei Mosca escludeva una tregua permanente. E Londra si aspettava più sabotaggi, in tutta Europa.","La realtà da cui siamo partiti è più dura. A fine 2026 Mosca escludeva una tregua permanente. E Londra si aspettava più sabotaggi, in tutta Europa.",0.5),
 ]),
 ("dicembre", 0.9, 0.6, [
  ("di1","A","Dicembre. L'Italia ha votato. Lo ha fatto con un debito vicino al centotrentanove per cento del Pil, e con la pensione spostata un mese più in là.","Dicembre. L'Italia ha votato. Lo ha fatto con un debito vicino al 139 per cento del Pil, e con la pensione spostata un mese più in là.",0.25),
  ("di2","A","Nel nostro scenario, più di un elettore su tre è rimasto a casa.",None,0.3),
  ("di3","A","Il nome di chi governa lo lasciamo in bianco. Quello, lo scrivete voi.",None,0.6),
 ]),
 ("belle", 0.7, 0.5, [
  ("be1","B","E poi c'è quello che un telegiornale di solito taglia. Pordenone, capitale della cultura. I ragazzi di mezzo mondo a Seul, con il Papa. Un telescopio europeo che parte a cercare altre Terre.",None,0.3),
  ("be2","A","E circa centotrenta milioni di bambini appena nati. Per loro il duemilaventisette sarà sempre l'anno uno.","E circa 130 milioni di bambini appena nati. Per loro il 2027 sarà sempre l'anno uno.",0.6),
 ]),
 ("chiusura", 0.8, 4.5, [
  ("ch1","A","Questo telegiornale finisce qui. Niente di quello che avete visto è ancora accaduto.",None,0.5),
  ("ch2","B","Alcune date arriveranno comunque. Il resto dipende da decisioni che nessuno ha ancora preso.",None,0.5),
  ("ch3","A","Buon duemilaventisette. Ci vediamo dopodomani.","Buon 2027. Ci vediamo dopodomani.",0.2),
 ]),
]
if __name__=="__main__":
    t=[l[2] for s in SCENE for l in s[3]]; print(len(t),"righe",sum(len(x.split()) for x in t),"parole",sum(map(len,t)),"caratteri")
