/**
 * Accurate Discover Canada page reference map and normalization helper.
 * Updated for 2026 edition (note: official Discover Canada PDF remains the 2012 text,
 * with modern context added directly inside question explanations).
 */

const referenceMap = {
    'rights-responsibilities': {
        general: "Discover Canada, p. 8–9, 'Rights and Responsibilities of Citizenship'",
        charter: "Discover Canada, p. 8, 'Rights and Responsibilities of Citizenship'",
        responsibilities: "Discover Canada, p. 9, 'Citizenship Responsibilities'",
        equality: "Discover Canada, p. 9, 'The Equality of Women and Men'",
        defending: "Discover Canada, p. 9, 'Defending Canada'",
        oath: "Discover Canada, p. 3, 'The Oath of Citizenship'"
    },
    'who-we-are': {
        general: "Discover Canada, p. 10–13, 'Who We Are'",
        aboriginal: "Discover Canada, p. 10–11, 'Aboriginal Peoples'",
        englishFrench: "Discover Canada, p. 11, 'English and French'",
        diversity: "Discover Canada, p. 12–13, 'Diversity in Canada'"
    },
    history: {
        earlyExplorers: "Discover Canada, p. 14, 'The First Europeans'",
        newFrance: "Discover Canada, p. 15, 'Royal New France'",
        war1812: "Discover Canada, p. 16–17, 'The War of 1812: The Fight for Canada'",
        confederation: "Discover Canada, p. 18–19, 'Confederation'",
        railway: "Discover Canada, p. 20, 'A Railway from Sea to Sea'",
        worldWars: "Discover Canada, p. 21–23, 'The World Wars'",
        modernCanada: "Discover Canada, p. 24–26, 'Modern Canada'"
    },
    government: {
        general: "Discover Canada, p. 28–35, 'How Canadians Govern Themselves'",
        federalState: "Discover Canada, p. 28, 'Federal State'",
        parliament: "Discover Canada, p. 28–29, 'Parliamentary Democracy'",
        monarchy: "Discover Canada, p. 29, 'Constitutional Monarchy'",
        elections: "Discover Canada, p. 30–32, 'Federal Elections'",
        otherLevels: "Discover Canada, p. 33, 'Other Levels of Government in Canada'",
        territorial: "Discover Canada, p. 35, 'Territorial Government'"
    },
    'justice-system': {
        general: "Discover Canada, p. 36–37, 'The Justice System'",
        courts: "Discover Canada, p. 37, 'Courts'",
        police: "Discover Canada, p. 37, 'Police'",
        legalHelp: "Discover Canada, p. 37, 'Getting Legal Help'"
    },
    symbols: {
        general: "Discover Canada, p. 38–41, 'Canadian Symbols'",
        crown: "Discover Canada, p. 38, 'The Canadian Crown'",
        flags: "Discover Canada, p. 38, 'Flags in Canada'",
        coatOfArms: "Discover Canada, p. 38–39, 'Coat of Arms and Motto'",
        parliamentBuildings: "Discover Canada, p. 39, 'Parliament Buildings'",
        sports: "Discover Canada, p. 39, 'Popular Sports'",
        anthems: "Discover Canada, p. 40, 'National Anthem'",
        honours: "Discover Canada, p. 40–41, 'The Order of Canada and Other Honours'",
        holidays: "Discover Canada, p. 41, 'National Public Holidays'"
    },
    economy: {
        general: "Discover Canada, p. 42–43, 'Canada's Economy'",
        tradingNation: "Discover Canada, p. 42, 'A Trading Nation'",
        usRelations: "Discover Canada, p. 43, 'Canada's Economy'"
    },
    regions: {
        general: "Discover Canada, p. 43–51, 'Canada's Regions'",
        capitals: "Discover Canada, p. 44, 'Capital City Table'",
        atlantic: "Discover Canada, p. 45–46, 'The Atlantic Provinces'",
        central: "Discover Canada, p. 46–47, 'Central Canada'",
        prairies: "Discover Canada, p. 47–48, 'The Prairie Provinces'",
        westCoast: "Discover Canada, p. 48–49, 'British Columbia'",
        north: "Discover Canada, p. 49–51, 'The Northern Territories'"
    },
    corrections: {
        "Discover Canada, p. 38, 'Geography'": "Discover Canada, p. 43, 'Canada's Regions'",
        "Discover Canada, p. 39": "Discover Canada, p. 11, 'English and French'",
        "Discover Canada, p. 42, 'National Symbols'": "Discover Canada, p. 38, 'Canadian Symbols'"
    }
};

/**
 * Normalizes legacy page references where needed.
 * @param {string} reference
 * @returns {string}
 */
function correctReference(reference) {
    if (!reference) return '';
    return referenceMap.corrections[reference] || reference;
}
