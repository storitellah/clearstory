/* Narretrieve Consent — translations (English, Kiswahili, Français) */
(function () {
  'use strict';

  const STRINGS = {
    en: {
      langName: 'English',
      appTitle: 'Consent Form',
      tagline: 'STORIES FOR A BETTER WORLD',
      formSubtitle: 'Multimedia Consent Form',
      intro:
        'Narretrieve collects photos, video, audio, and interviews to tell true stories for nonprofit and development work. This form asks for your permission. Please read it, ask any questions, and only sign if you agree.',

      // Sections
      secAssignment: 'Assignment',
      secProject: 'Project details',
      secParticipant: 'Participant details',
      secGuardian: 'Guardian (required if participant is under 18)',
      secPhoto: 'Bio photo',
      secConsent: 'Your consent',
      secSignature: 'Signatures',
      secNotes: 'Notes',
      secPrivacy: 'Privacy notice',

      // Assignment
      assignmentCode: 'Assignment PIN code',
      assignmentHint: 'Optional — enter the code from your Narretrieve coordinator to load project details.',
      applyCode: 'Apply code',
      codeApplied: 'Assignment loaded',
      codeError: 'Code not found. Check the code or try again when online.',
      codeOfflineCached: 'Assignment loaded from device (offline).',
      clientFormAttached: 'This assignment uses a client-supplied consent form. The participant signs that form; a signature page is added to it.',
      viewClientForm: 'View client form',

      // Project
      projectName: 'Project name',
      projectLocation: 'Project location',
      date: 'Date',

      // Participant
      fullName: 'Full name',
      age: 'Age',
      phone: 'Phone number',
      email: 'Email address',
      idNumber: 'ID or passport number (optional)',
      organization: 'Organization or community (optional)',
      role: 'Role in the project',
      rolePlaceholder: 'e.g. Participant, staff member, community leader',
      language: 'Consent language',

      // Guardian
      guardianName: 'Guardian full name',
      guardianPhone: 'Guardian phone number',
      guardianRelation: 'Guardian relationship',
      guardianRelationPlaceholder: 'e.g. Parent, aunt, teacher',

      // Photo
      takePhoto: 'Take photo',
      uploadPhoto: 'Upload photo',
      retakePhoto: 'Retake',
      removePhoto: 'Remove',
      photoHint: 'A simple head-and-shoulders photo used only to identify this consent form.',
      cameraDenied:
        'Camera access was blocked. Allow camera permission in your browser settings, or use “Upload photo” instead.',
      cameraUnavailable: 'No camera found on this device. Use “Upload photo” instead.',
      capture: 'Capture',
      cancel: 'Cancel',

      // Consent checkboxes
      consentIntro: 'Please tick each statement you agree with:',
      cPhoto: 'I consent to being photographed.',
      cVideo: 'I consent to being filmed.',
      cAudio: 'I consent to being audio recorded.',
      cInterview: 'I consent to being interviewed.',
      cName: 'I consent to my name being used.',
      cUse: 'I consent to my image, voice, and story being used in project communications.',
      cQuestions: 'I understand I can ask questions before signing.',
      cUnderstand: 'I understand how the material may be used.',
      cTrue: 'I confirm that the information I have provided is true.',
      cVoluntary: 'I confirm that I am signing voluntarily.',

      legalTitle: 'What you are agreeing to',
      legalText:
        'I grant Narretrieve Productions Ltd (“Narretrieve”) and its approved project partners permission to record, use, edit, translate, caption, subtitle, archive, and publish the photographs, video, audio recordings, interviews, and stories collected from me for this project. Permitted uses include documentary storytelling, social media, websites, reports and publications, donor communications, NGO and development communications, editorial and promotional materials, archival use, and internal organizational use. No payment is due to me for these uses. Materials may be used worldwide, without time limit, unless I withdraw my consent. I may withdraw consent for future use at any time by writing to hello@narretrieve.com. This consent covers only the uses I have ticked above.',

      // Signature
      participantSignature: 'Participant signature',
      guardianSigns: 'If under 18, the guardian signs here on the participant’s behalf.',
      staffName: 'Narretrieve staff collecting consent',
      staffSignature: 'Staff signature (optional)',
      signHere: 'Sign here with your finger, stylus, or mouse',
      clear: 'Clear',
      undo: 'Undo',

      notesPlaceholder: 'Anything to note about this consent (context, limits, follow-ups)…',

      privacyText:
        'Your details are used only to record your consent. The form is saved on this device until it is submitted, then sent securely to Narretrieve (hello@narretrieve.com). Your photo and signature travel only inside the final PDF. You can ask Narretrieve to delete your data at any time. Forms saved on this device can be deleted after they are sent.',

      // Buttons / status
      saveDraft: 'Save draft',
      submit: 'Submit consent form',
      newForm: 'New form',
      savedForms: 'Saved forms',
      close: 'Close',
      delete: 'Delete',
      download: 'Download PDF',
      share: 'Share',
      required: 'Required',
      requiredConsents: 'These confirmations are required to submit:',
      fillRequired: 'Please complete the required fields:',
      signatureRequired: 'Participant signature is required.',
      guardianRequired: 'Guardian details are required for participants under 18.',

      statusDraft: 'Draft — saved on this device',
      statusReady: 'Submitted — waiting for internet',
      statusSyncing: 'Sending…',
      statusSynced: 'Synced — emailed to Narretrieve',
      statusFailed: 'Sync problem — will retry',
      online: 'Online',
      offline: 'Offline — forms are saved on this device and sent when internet returns',
      autoSaved: 'Saved automatically',
      submittedOffline:
        'Form saved and queued. It will be emailed to Narretrieve automatically when the internet returns. You can also share or download the PDF now.',
      submittedOnline: 'Form submitted and emailed to Narretrieve.',
      deleteConfirm: 'Delete this form from the device? This cannot be undone.',
      deleteSyncedHint: 'Synced forms can be deleted safely — Narretrieve already has the PDF.',
      shareUnsupported:
        'Direct sharing is not supported in this browser. The PDF has been downloaded instead — share it via Bluetooth, AirDrop, or any file-sharing app from your Files/Downloads.',
      offlineNote:
        'Offline mode: email sending, assignment code lookup, and the admin dashboard need internet. Everything else — filling forms, photos, signatures, PDFs, sharing/downloading — works offline.',

      // PIN lock
      lockTitle: 'Staff lock',
      lockEnter: 'Enter staff PIN',
      lockSet: 'Set a 4-digit staff PIN',
      lockConfirm: 'Confirm PIN',
      lockChange: 'Change PIN',
      lockDisable: 'Remove PIN',
      lockEnable: 'Set staff PIN',
      lockWrong: 'Wrong PIN. Try again.',
      lockMismatch: 'PINs do not match.',
      lockHint: 'The PIN locks this app on shared devices. It protects locally saved forms.',
      unlock: 'Unlock',

      pdfTitle: 'MULTIMEDIA CONSENT FORM',
      pdfSignedAt: 'Signed at',
      pdfConsentGiven: 'Agreed',
      pdfConsentNotGiven: 'Not agreed',
      pdfParticipant: 'Participant',
      pdfProject: 'Project',
      pdfConsent: 'Consent given',
      pdfAddendumTitle: 'SIGNATURE PAGE — CLIENT CONSENT FORM',
      pdfAddendumNote:
        'This signature page was completed with the Narretrieve Consent app and is attached to the client-supplied consent form above.',
      pdfPage: 'Page',
    },

    sw: {
      langName: 'Kiswahili',
      appTitle: 'Fomu ya Ridhaa',
      tagline: 'STORIES FOR A BETTER WORLD',
      formSubtitle: 'Fomu ya Ridhaa ya Vyombo vya Habari',
      intro:
        'Narretrieve hukusanya picha, video, sauti na mahojiano ili kusimulia hadithi za kweli kwa kazi za mashirika yasiyo ya kiserikali na maendeleo. Fomu hii inaomba ruhusa yako. Tafadhali isome, uliza maswali yoyote, na utie sahihi tu ukikubali.',

      secAssignment: 'Kazi maalum',
      secProject: 'Maelezo ya mradi',
      secParticipant: 'Maelezo ya mshiriki',
      secGuardian: 'Mlezi (lazima ikiwa mshiriki ana chini ya miaka 18)',
      secPhoto: 'Picha ya utambulisho',
      secConsent: 'Ridhaa yako',
      secSignature: 'Sahihi',
      secNotes: 'Maelezo ya ziada',
      secPrivacy: 'Taarifa ya faragha',

      assignmentCode: 'Nambari ya PIN ya kazi',
      assignmentHint: 'Si lazima — weka nambari kutoka kwa mratibu wa Narretrieve ili kupakia maelezo ya mradi.',
      applyCode: 'Tumia nambari',
      codeApplied: 'Kazi imepakiwa',
      codeError: 'Nambari haipatikani. Angalia nambari au jaribu tena ukiwa mtandaoni.',
      codeOfflineCached: 'Kazi imepakiwa kutoka kwenye kifaa (nje ya mtandao).',
      clientFormAttached:
        'Kazi hii inatumia fomu ya ridhaa ya mteja. Mshiriki anatia sahihi fomu hiyo; ukurasa wa sahihi unaongezwa.',
      viewClientForm: 'Ona fomu ya mteja',

      projectName: 'Jina la mradi',
      projectLocation: 'Mahali pa mradi',
      date: 'Tarehe',

      fullName: 'Jina kamili',
      age: 'Umri',
      phone: 'Nambari ya simu',
      email: 'Barua pepe',
      idNumber: 'Nambari ya kitambulisho au pasipoti (hiari)',
      organization: 'Shirika au jamii (hiari)',
      role: 'Nafasi yako katika mradi',
      rolePlaceholder: 'k.m. Mshiriki, mfanyakazi, kiongozi wa jamii',
      language: 'Lugha ya ridhaa',

      guardianName: 'Jina kamili la mlezi',
      guardianPhone: 'Nambari ya simu ya mlezi',
      guardianRelation: 'Uhusiano wa mlezi',
      guardianRelationPlaceholder: 'k.m. Mzazi, shangazi, mwalimu',

      takePhoto: 'Piga picha',
      uploadPhoto: 'Pakia picha',
      retakePhoto: 'Piga tena',
      removePhoto: 'Ondoa',
      photoHint: 'Picha rahisi ya kichwa na mabega inayotumika tu kutambulisha fomu hii ya ridhaa.',
      cameraDenied:
        'Ruhusa ya kamera imezuiwa. Ruhusu kamera katika mipangilio ya kivinjari chako, au tumia “Pakia picha”.',
      cameraUnavailable: 'Hakuna kamera kwenye kifaa hiki. Tumia “Pakia picha”.',
      capture: 'Piga',
      cancel: 'Ghairi',

      consentIntro: 'Tafadhali weka alama kwenye kila kauli unayokubaliana nayo:',
      cPhoto: 'Ninakubali kupigwa picha.',
      cVideo: 'Ninakubali kurekodiwa kwa video.',
      cAudio: 'Ninakubali kurekodiwa kwa sauti.',
      cInterview: 'Ninakubali kuhojiwa.',
      cName: 'Ninakubali jina langu litumike.',
      cUse: 'Ninakubali picha yangu, sauti yangu na hadithi yangu vitumike katika mawasiliano ya mradi.',
      cQuestions: 'Ninaelewa kuwa ninaweza kuuliza maswali kabla ya kutia sahihi.',
      cUnderstand: 'Ninaelewa jinsi nyenzo hizi zinavyoweza kutumika.',
      cTrue: 'Ninathibitisha kuwa taarifa nilizotoa ni za kweli.',
      cVoluntary: 'Ninathibitisha kuwa ninatia sahihi kwa hiari yangu.',

      legalTitle: 'Unachokubali',
      legalText:
        'Ninaipa Narretrieve Productions Ltd (“Narretrieve”) na washirika wake walioidhinishwa ruhusa ya kurekodi, kutumia, kuhariri, kutafsiri, kuweka manukuu, kuhifadhi na kuchapisha picha, video, rekodi za sauti, mahojiano na hadithi zilizokusanywa kutoka kwangu kwa mradi huu. Matumizi yanayoruhusiwa ni pamoja na usimulizi wa hadithi za kidokumentari, mitandao ya kijamii, tovuti, ripoti na machapisho, mawasiliano na wafadhili, mawasiliano ya mashirika yasiyo ya kiserikali na maendeleo, matumizi ya kihariri na ya kimatangazo, kuhifadhiwa kwenye kumbukumbu, na matumizi ya ndani ya shirika. Sitalipwa kwa matumizi haya. Nyenzo zinaweza kutumika popote duniani, bila kikomo cha muda, isipokuwa nikiondoa ridhaa yangu. Ninaweza kuondoa ridhaa kwa matumizi ya baadaye wakati wowote kwa kuandikia hello@narretrieve.com. Ridhaa hii inahusu tu matumizi niliyoweka alama hapo juu.',

      participantSignature: 'Sahihi ya mshiriki',
      guardianSigns: 'Ikiwa chini ya miaka 18, mlezi anatia sahihi hapa kwa niaba ya mshiriki.',
      staffName: 'Mfanyakazi wa Narretrieve anayekusanya ridhaa',
      staffSignature: 'Sahihi ya mfanyakazi (hiari)',
      signHere: 'Tia sahihi hapa kwa kidole, kalamu ya skrini, au kipanya',
      clear: 'Futa',
      undo: 'Rudisha',

      notesPlaceholder: 'Jambo lolote la kuzingatia kuhusu ridhaa hii…',

      privacyText:
        'Taarifa zako zinatumika tu kurekodi ridhaa yako. Fomu huhifadhiwa kwenye kifaa hiki hadi itumwe, kisha hutumwa kwa usalama kwa Narretrieve (hello@narretrieve.com). Picha na sahihi yako husafiri tu ndani ya PDF ya mwisho. Unaweza kuomba Narretrieve kufuta taarifa zako wakati wowote. Fomu zilizohifadhiwa kwenye kifaa hiki zinaweza kufutwa baada ya kutumwa.',

      saveDraft: 'Hifadhi rasimu',
      submit: 'Wasilisha fomu ya ridhaa',
      newForm: 'Fomu mpya',
      savedForms: 'Fomu zilizohifadhiwa',
      close: 'Funga',
      delete: 'Futa',
      download: 'Pakua PDF',
      share: 'Shiriki',
      required: 'Lazima',
      requiredConsents: 'Uthibitisho huu unahitajika ili kuwasilisha:',
      fillRequired: 'Tafadhali jaza sehemu zinazohitajika:',
      signatureRequired: 'Sahihi ya mshiriki inahitajika.',
      guardianRequired: 'Maelezo ya mlezi yanahitajika kwa washiriki walio chini ya miaka 18.',

      statusDraft: 'Rasimu — imehifadhiwa kwenye kifaa hiki',
      statusReady: 'Imewasilishwa — inasubiri intaneti',
      statusSyncing: 'Inatuma…',
      statusSynced: 'Imetumwa — imefika Narretrieve',
      statusFailed: 'Tatizo la kutuma — itajaribu tena',
      online: 'Mtandaoni',
      offline: 'Nje ya mtandao — fomu zinahifadhiwa kwenye kifaa na kutumwa intaneti ikirudi',
      autoSaved: 'Imehifadhiwa kiotomatiki',
      submittedOffline:
        'Fomu imehifadhiwa na kupangwa. Itatumwa kwa Narretrieve kiotomatiki intaneti ikirudi. Unaweza pia kushiriki au kupakua PDF sasa.',
      submittedOnline: 'Fomu imewasilishwa na kutumwa kwa Narretrieve.',
      deleteConfirm: 'Futa fomu hii kutoka kwenye kifaa? Hatua hii haiwezi kurudishwa.',
      deleteSyncedHint: 'Fomu zilizotumwa zinaweza kufutwa salama — Narretrieve tayari ina PDF.',
      shareUnsupported:
        'Kushiriki moja kwa moja hakupatikani kwenye kivinjari hiki. PDF imepakuliwa badala yake — ishiriki kupitia Bluetooth, AirDrop, au programu yoyote ya kushiriki faili.',
      offlineNote:
        'Hali ya nje ya mtandao: kutuma barua pepe, kutafuta nambari ya kazi, na dashibodi ya msimamizi vinahitaji intaneti. Mengine yote — kujaza fomu, picha, sahihi, PDF, kushiriki/kupakua — yanafanya kazi nje ya mtandao.',

      lockTitle: 'Kufuli ya wafanyakazi',
      lockEnter: 'Weka PIN ya wafanyakazi',
      lockSet: 'Weka PIN ya tarakimu 4',
      lockConfirm: 'Thibitisha PIN',
      lockChange: 'Badilisha PIN',
      lockDisable: 'Ondoa PIN',
      lockEnable: 'Weka PIN ya wafanyakazi',
      lockWrong: 'PIN si sahihi. Jaribu tena.',
      lockMismatch: 'PIN hazifanani.',
      lockHint: 'PIN hufunga programu hii kwenye vifaa vinavyoshirikiwa. Inalinda fomu zilizohifadhiwa.',
      unlock: 'Fungua',

      pdfTitle: 'FOMU YA RIDHAA YA VYOMBO VYA HABARI',
      pdfSignedAt: 'Imetiwa sahihi',
      pdfConsentGiven: 'Amekubali',
      pdfConsentNotGiven: 'Hajakubali',
      pdfParticipant: 'Mshiriki',
      pdfProject: 'Mradi',
      pdfConsent: 'Ridhaa iliyotolewa',
      pdfAddendumTitle: 'UKURASA WA SAHIHI — FOMU YA RIDHAA YA MTEJA',
      pdfAddendumNote:
        'Ukurasa huu wa sahihi ulikamilishwa kwa programu ya Narretrieve Consent na umeambatanishwa na fomu ya ridhaa ya mteja hapo juu.',
      pdfPage: 'Ukurasa',
    },

    fr: {
      langName: 'Français',
      appTitle: 'Formulaire de consentement',
      tagline: 'STORIES FOR A BETTER WORLD',
      formSubtitle: 'Formulaire de consentement multimédia',
      intro:
        'Narretrieve recueille des photos, des vidéos, des enregistrements audio et des entretiens pour raconter des histoires vraies au service des ONG et du développement. Ce formulaire demande votre permission. Lisez-le, posez vos questions et ne signez que si vous êtes d’accord.',

      secAssignment: 'Mission',
      secProject: 'Détails du projet',
      secParticipant: 'Détails du participant',
      secGuardian: 'Tuteur (obligatoire si le participant a moins de 18 ans)',
      secPhoto: 'Photo d’identification',
      secConsent: 'Votre consentement',
      secSignature: 'Signatures',
      secNotes: 'Remarques',
      secPrivacy: 'Avis de confidentialité',

      assignmentCode: 'Code PIN de mission',
      assignmentHint: 'Facultatif — saisissez le code fourni par votre coordinateur Narretrieve pour charger les détails du projet.',
      applyCode: 'Appliquer le code',
      codeApplied: 'Mission chargée',
      codeError: 'Code introuvable. Vérifiez le code ou réessayez en ligne.',
      codeOfflineCached: 'Mission chargée depuis l’appareil (hors ligne).',
      clientFormAttached:
        'Cette mission utilise le formulaire de consentement du client. Le participant signe ce formulaire ; une page de signature y est ajoutée.',
      viewClientForm: 'Voir le formulaire du client',

      projectName: 'Nom du projet',
      projectLocation: 'Lieu du projet',
      date: 'Date',

      fullName: 'Nom complet',
      age: 'Âge',
      phone: 'Numéro de téléphone',
      email: 'Adresse e-mail',
      idNumber: 'Numéro de carte d’identité ou de passeport (facultatif)',
      organization: 'Organisation ou communauté (facultatif)',
      role: 'Rôle dans le projet',
      rolePlaceholder: 'p. ex. Participant, membre du personnel, leader communautaire',
      language: 'Langue du consentement',

      guardianName: 'Nom complet du tuteur',
      guardianPhone: 'Téléphone du tuteur',
      guardianRelation: 'Lien avec le participant',
      guardianRelationPlaceholder: 'p. ex. Parent, tante, enseignant',

      takePhoto: 'Prendre une photo',
      uploadPhoto: 'Importer une photo',
      retakePhoto: 'Reprendre',
      removePhoto: 'Supprimer',
      photoHint: 'Une simple photo tête-épaules servant uniquement à identifier ce formulaire.',
      cameraDenied:
        'L’accès à la caméra est bloqué. Autorisez la caméra dans les réglages du navigateur, ou utilisez « Importer une photo ».',
      cameraUnavailable: 'Aucune caméra sur cet appareil. Utilisez « Importer une photo ».',
      capture: 'Capturer',
      cancel: 'Annuler',

      consentIntro: 'Cochez chaque affirmation avec laquelle vous êtes d’accord :',
      cPhoto: 'Je consens à être photographié(e).',
      cVideo: 'Je consens à être filmé(e).',
      cAudio: 'Je consens à être enregistré(e) en audio.',
      cInterview: 'Je consens à être interviewé(e).',
      cName: 'Je consens à ce que mon nom soit utilisé.',
      cUse: 'Je consens à ce que mon image, ma voix et mon histoire soient utilisées dans les communications du projet.',
      cQuestions: 'Je comprends que je peux poser des questions avant de signer.',
      cUnderstand: 'Je comprends comment le contenu peut être utilisé.',
      cTrue: 'Je confirme que les informations fournies sont exactes.',
      cVoluntary: 'Je confirme que je signe volontairement.',

      legalTitle: 'Ce que vous acceptez',
      legalText:
        'J’accorde à Narretrieve Productions Ltd (« Narretrieve ») et à ses partenaires de projet approuvés la permission d’enregistrer, d’utiliser, de modifier, de traduire, de sous-titrer, d’archiver et de publier les photographies, vidéos, enregistrements audio, entretiens et récits recueillis auprès de moi pour ce projet. Les utilisations autorisées comprennent le récit documentaire, les réseaux sociaux, les sites web, les rapports et publications, les communications avec les donateurs, les communications des ONG et du développement, les usages éditoriaux et promotionnels, l’archivage et l’usage interne de l’organisation. Aucune rémunération ne m’est due pour ces utilisations. Le contenu peut être utilisé dans le monde entier, sans limite de durée, sauf retrait de mon consentement. Je peux retirer mon consentement pour les utilisations futures à tout moment en écrivant à hello@narretrieve.com. Ce consentement couvre uniquement les utilisations cochées ci-dessus.',

      participantSignature: 'Signature du participant',
      guardianSigns: 'Si moins de 18 ans, le tuteur signe ici au nom du participant.',
      staffName: 'Membre du personnel Narretrieve recueillant le consentement',
      staffSignature: 'Signature du personnel (facultatif)',
      signHere: 'Signez ici avec le doigt, un stylet ou la souris',
      clear: 'Effacer',
      undo: 'Annuler le trait',

      notesPlaceholder: 'Toute remarque concernant ce consentement…',

      privacyText:
        'Vos informations servent uniquement à enregistrer votre consentement. Le formulaire est conservé sur cet appareil jusqu’à son envoi, puis transmis de façon sécurisée à Narretrieve (hello@narretrieve.com). Votre photo et votre signature ne circulent que dans le PDF final. Vous pouvez demander à Narretrieve de supprimer vos données à tout moment. Les formulaires enregistrés sur cet appareil peuvent être supprimés après envoi.',

      saveDraft: 'Enregistrer le brouillon',
      submit: 'Soumettre le formulaire',
      newForm: 'Nouveau formulaire',
      savedForms: 'Formulaires enregistrés',
      close: 'Fermer',
      delete: 'Supprimer',
      download: 'Télécharger le PDF',
      share: 'Partager',
      required: 'Obligatoire',
      requiredConsents: 'Ces confirmations sont obligatoires pour soumettre :',
      fillRequired: 'Veuillez remplir les champs obligatoires :',
      signatureRequired: 'La signature du participant est obligatoire.',
      guardianRequired: 'Les informations du tuteur sont obligatoires pour les moins de 18 ans.',

      statusDraft: 'Brouillon — enregistré sur cet appareil',
      statusReady: 'Soumis — en attente d’internet',
      statusSyncing: 'Envoi…',
      statusSynced: 'Synchronisé — envoyé à Narretrieve',
      statusFailed: 'Problème d’envoi — nouvelle tentative prévue',
      online: 'En ligne',
      offline: 'Hors ligne — les formulaires sont enregistrés sur l’appareil et envoyés au retour d’internet',
      autoSaved: 'Enregistré automatiquement',
      submittedOffline:
        'Formulaire enregistré et mis en file. Il sera envoyé automatiquement à Narretrieve au retour d’internet. Vous pouvez aussi partager ou télécharger le PDF maintenant.',
      submittedOnline: 'Formulaire soumis et envoyé à Narretrieve.',
      deleteConfirm: 'Supprimer ce formulaire de l’appareil ? Cette action est irréversible.',
      deleteSyncedHint: 'Les formulaires synchronisés peuvent être supprimés — Narretrieve a déjà le PDF.',
      shareUnsupported:
        'Le partage direct n’est pas pris en charge par ce navigateur. Le PDF a été téléchargé — partagez-le via Bluetooth, AirDrop ou toute application de partage de fichiers.',
      offlineNote:
        'Mode hors ligne : l’envoi d’e-mails, la recherche de codes de mission et le tableau de bord admin nécessitent internet. Tout le reste — formulaires, photos, signatures, PDF, partage/téléchargement — fonctionne hors ligne.',

      lockTitle: 'Verrou personnel',
      lockEnter: 'Saisir le PIN du personnel',
      lockSet: 'Définir un PIN à 4 chiffres',
      lockConfirm: 'Confirmer le PIN',
      lockChange: 'Changer le PIN',
      lockDisable: 'Supprimer le PIN',
      lockEnable: 'Définir un PIN',
      lockWrong: 'PIN incorrect. Réessayez.',
      lockMismatch: 'Les PIN ne correspondent pas.',
      lockHint: 'Le PIN verrouille l’application sur les appareils partagés. Il protège les formulaires enregistrés.',
      unlock: 'Déverrouiller',

      pdfTitle: 'FORMULAIRE DE CONSENTEMENT MULTIMÉDIA',
      pdfSignedAt: 'Signé le',
      pdfConsentGiven: 'Accordé',
      pdfConsentNotGiven: 'Non accordé',
      pdfParticipant: 'Participant',
      pdfProject: 'Projet',
      pdfConsent: 'Consentements accordés',
      pdfAddendumTitle: 'PAGE DE SIGNATURE — FORMULAIRE DU CLIENT',
      pdfAddendumNote:
        'Cette page de signature a été complétée avec l’application Narretrieve Consent et est jointe au formulaire de consentement du client ci-dessus.',
      pdfPage: 'Page',
    },
  };

  const CONSENT_KEYS = [
    'cPhoto',
    'cVideo',
    'cAudio',
    'cInterview',
    'cName',
    'cUse',
    'cQuestions',
    'cUnderstand',
    'cTrue',
    'cVoluntary',
  ];

  // The last four are confirmations required for a valid submission.
  const REQUIRED_CONSENT_KEYS = ['cQuestions', 'cUnderstand', 'cTrue', 'cVoluntary'];

  let current = localStorage.getItem('nrt-lang') || 'en';
  if (!STRINGS[current]) current = 'en';

  function t(key, lang) {
    const l = lang || current;
    return (STRINGS[l] && STRINGS[l][key]) || STRINGS.en[key] || key;
  }

  function setLang(lang) {
    if (!STRINGS[lang]) return;
    current = lang;
    localStorage.setItem('nrt-lang', lang);
    document.documentElement.lang = lang;
    applyTranslations();
    document.dispatchEvent(new CustomEvent('nrt:langchange', { detail: { lang } }));
  }

  function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('[data-i18n-label]').forEach((el) => {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-label')));
    });
  }

  window.NRT_I18N = {
    t,
    setLang,
    applyTranslations,
    getLang: () => current,
    languages: Object.keys(STRINGS).map((code) => ({ code, name: STRINGS[code].langName })),
    CONSENT_KEYS,
    REQUIRED_CONSENT_KEYS,
  };
})();
