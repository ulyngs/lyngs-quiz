export type Language = 'en' | 'da';

export const translations = {
    en: {
        // Game phases and buttons
        welcomeTo: 'Welcome to',
        startGame: 'Start Game',
        createGame: 'Create Game',
        finalJeopardy: 'Final Oxfordy',
        goToFinal: 'Go to Final',
        placeWagers: 'Place Wagers',
        revealQuestion: 'Reveal Question',
        revealAnswer: 'Reveal Answer',
        scoreAnswers: 'Score Answers',
        playAgain: 'Play Again',
        correct: 'Correct',
        incorrect: 'Incorrect',
        showAnswer: 'Show Answer',
        backToBoard: 'Back to Board',
        loading: 'Loading...',
        edit: 'EDIT',
        play: 'PLAY',
        resetAll: 'Reset All',
        resetGameWarning: 'Are you sure you want to reset the game? All game progress will be lost.',

        // Editor panel
        gameEditor: 'Game Editor',
        saveRestore: 'Save & Restore',
        settings: 'Settings',
        categories: 'Categories',
        questions: 'Questions',
        question: 'Question',
        answer: 'Answer',
        title: 'Title',
        gameTitle: 'Game Title',
        currencySymbol: 'Currency Symbol',
        language: 'Language',
        english: 'English',
        danish: 'Danish',
        fontSize: 'Font Size',
        small: 'Small',
        medium: 'Medium',
        large: 'Large',
        extraLarge: 'Extra Large',

        // Save/Load
        gameName: 'Game Name',
        save: 'Save',
        savedGames: 'Saved Games',
        restore: 'Restore',
        export: 'Export',
        delete: 'Delete',
        importFromFile: 'Import from File',
        areYouSure: 'Are you sure?',
        cancel: 'Cancel',
        deleteForever: 'Delete Forever',
        exported: 'Exported',
        loaded: 'Loaded',
        gameImportedSuccessfully: 'Game imported successfully!',
        invalidGameFileFormat: 'Invalid game file format',
        failedToParseGameFile: 'Failed to parse game file',
        failedToExportGame: 'Failed to export game',
        unsavedChangesWarning: 'You have unsaved changes to your current game board. Are you sure you want to load another game? Your current changes will be lost.',
        savesCurrentTemplateInfo: 'Saves the current categories and questions as a reusable template.',

        // Teams
        team: 'Team',
        wager: 'Wager',
        score: 'Score',

        // Daily Double
        dailyDouble: 'Daily Double!',

        // Final Jeopardy
        category: 'Category',
        finalCategory: 'Final Category',
        finalJeopardyQuestion: 'Final Jeopardy Question',
        correctAnswer: 'Correct Answer',
        showWinner: 'Show Winner',
        teamsWritingWagers: '(Teams writing wagers on paper...)',
        teamsWritingAnswers: '(Teams writing answers on paper...)',
    },
    da: {
        // Game phases and buttons
        welcomeTo: 'Velkommen til',
        startGame: 'Start Spil',
        createGame: 'Opret Spil',
        finalJeopardy: 'Finalen',
        goToFinal: 'Gå til Finalen',
        placeWagers: 'Placér Indsatser',
        revealQuestion: 'Vis Spørgsmål',
        revealAnswer: 'Vis Svar',
        scoreAnswers: 'Bedøm Svar',
        playAgain: 'Spil Igen',
        correct: 'Rigtigt',
        incorrect: 'Forkert',
        showAnswer: 'Vis Svar',
        backToBoard: 'Tilbage til Tavlen',
        loading: 'Indlæser...',
        edit: 'REDIGER',
        play: 'SPIL',
        resetAll: 'Nulstil Alt',
        resetGameWarning: 'Er du sikker på, at du vil nulstille spillet? Alt spilfremgang vil gå tabt.',

        // Editor panel
        gameEditor: 'Spilredigering',
        saveRestore: 'Gem & Gendan',
        settings: 'Indstillinger',
        categories: 'Kategorier',
        questions: 'Spørgsmål',
        question: 'Spørgsmål',
        answer: 'Svar',
        title: 'Titel',
        gameTitle: 'Spiltitel',
        currencySymbol: 'Valutasymbol',
        language: 'Sprog',
        english: 'Engelsk',
        danish: 'Dansk',
        fontSize: 'Skriftstørrelse',
        small: 'Lille',
        medium: 'Medium',
        large: 'Stor',
        extraLarge: 'Ekstra Stor',

        // Save/Load
        gameName: 'Spilnavn',
        save: 'Gem',
        savedGames: 'Gemte Spil',
        restore: 'Gendan',
        export: 'Eksportér',
        delete: 'Slet',
        importFromFile: 'Importér fra Fil',
        areYouSure: 'Er du sikker?',
        cancel: 'Annuller',
        deleteForever: 'Slet for Altid',
        exported: 'Eksporteret',
        loaded: 'Indlæst',
        gameImportedSuccessfully: 'Spil importeret!',
        invalidGameFileFormat: 'Ugyldigt filformat',
        failedToParseGameFile: 'Kunne ikke læse spilfilen',
        failedToExportGame: 'Kunne ikke eksportere spil',
        unsavedChangesWarning: 'Du har ikke-gemte ændringer. Er du sikker på, at du vil indlæse et andet spil? Dine nuværende ændringer vil gå tabt.',
        savesCurrentTemplateInfo: 'Gemmer de nuværende kategorier og spørgsmål som en genanvendelig skabelon.',

        // Teams
        team: 'Hold',
        wager: 'Indsats',
        score: 'Point',

        // Daily Double
        dailyDouble: 'Dagens Dobbelt!',

        // Final Jeopardy
        category: 'Kategori',
        finalCategory: 'Finalekategori',
        finalJeopardyQuestion: 'Finale Spørgsmål',
        correctAnswer: 'Korrekte Svar',
        showWinner: 'Vis Vinder',
        teamsWritingWagers: '(Hold skriver indsatser på papir...)',
        teamsWritingAnswers: '(Hold skriver svar på papir...)',
    }
} as const;

export type TranslationKey = keyof typeof translations.en;

export function t(language: Language, key: TranslationKey): string {
    return translations[language][key];
}
