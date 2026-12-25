/**
 * Structured 2026 Canadian Citizenship Study Guide & Reference Data.
 * All current officeholders, parliamentary seats, and statistics verified as of December 2026.
 */

const STUDY_GUIDE_DATA = {
    lastVerified: 'December 2026',

    examFacts: {
        questionsCount: 20,
        passingScore: 15,
        passingPercent: 75,
        timeLimitMinutes: 45,
        ageRange: '18–54',
        testWindowDays: 30,
        maxAttempts: 3,
        formats: 'Multiple-choice & True/False',
        languages: 'English or French',
        officialGuideTitle: 'Discover Canada: The Rights and Responsibilities of Citizenship'
    },

    categories: [
        {
            id: 'rights-responsibilities',
            name: 'Rights & Responsibilities',
            shortName: 'Rights',
            icon: 'fa-scale-balanced',
            pages: 'pp. 3, 8–9',
            simWeight: 3,
            description: 'Magna Carta, Charter freedoms, citizenship duties, Oath, and test rules.'
        },
        {
            id: 'who-we-are',
            name: 'Who We Are',
            shortName: 'Identity',
            icon: 'fa-users',
            pages: 'pp. 10–13',
            simWeight: 2,
            description: 'Founding peoples, Indigenous heritage, diversity, languages, and icons.'
        },
        {
            id: 'history',
            name: "Canada's History",
            shortName: 'History',
            icon: 'fa-landmark',
            pages: 'pp. 14–26',
            simWeight: 4,
            description: 'Explorers, War of 1812, Confederation, World Wars, and modern Canada.'
        },
        {
            id: 'government',
            name: 'Government & Elections',
            shortName: 'Government',
            icon: 'fa-building-columns',
            pages: 'pp. 28–35',
            simWeight: 4,
            description: 'Parliament, 2026 leaders, 343 ridings, voting rules, and levels of government.'
        },
        {
            id: 'justice-system',
            name: 'Justice System',
            shortName: 'Justice',
            icon: 'fa-gavel',
            pages: 'pp. 36–37',
            simWeight: 1,
            description: 'Rule of law, Supreme Court, RCMP, Legal Aid, and Quebec Civil Code.'
        },
        {
            id: 'symbols',
            name: 'Symbols & Holidays',
            shortName: 'Symbols',
            icon: 'fa-leaf',
            pages: 'pp. 38–41',
            simWeight: 2,
            description: 'Flag, Crown, anthems, Victoria Cross, sports, and national holidays.'
        },
        {
            id: 'economy',
            name: "Canada's Economy",
            shortName: 'Economy',
            icon: 'fa-chart-line',
            pages: 'pp. 42–43',
            simWeight: 1,
            description: 'Industries, CUSMA/USMCA, G7, trading ties, and the Peace Arch.'
        },
        {
            id: 'regions',
            name: 'Regions & Geography',
            shortName: 'Regions',
            icon: 'fa-map-location-dot',
            pages: 'pp. 43–51',
            simWeight: 3,
            description: 'Five regions, all 13 capitals, Great Lakes, prairies, coast, and Arctic.'
        }
    ],

    federalLeaders2026: [
        {
            role: 'Head of State (Sovereign)',
            name: 'His Majesty King Charles III',
            detail: 'King of Canada since September 2022',
            icon: 'fa-crown'
        },
        {
            role: 'Governor General of Canada',
            name: 'Louise Arbour',
            detail: '31st Governor General · Sworn in June 8, 2026 (succeeded Mary Simon)',
            icon: 'fa-shield-halved'
        },
        {
            role: 'Prime Minister of Canada',
            name: 'Mark Carney',
            detail: '24th PM · Liberal Party · Assumed office March 2025',
            icon: 'fa-landmark-flag'
        },
        {
            role: 'Leader of the Official Opposition',
            name: 'Pierre Poilievre',
            detail: 'Conservative Party of Canada',
            icon: 'fa-comments'
        },
        {
            role: 'Chief Justice of Canada',
            name: 'Richard Wagner',
            detail: '18th Chief Justice · Supreme Court of Canada (9 judges)',
            icon: 'fa-scale-balanced'
        },
        {
            role: 'Speaker of the House of Commons',
            name: 'Francis Scarpaleggia',
            detail: 'Presides neutrally over House debates (since May 2025)',
            icon: 'fa-gavel'
        }
    ],

    parliamentSnapshot: [
        { label: 'House of Commons Seats', value: '343', note: '172 for majority (was 338 pre-2025; 2012 guide prints 308)' },
        { label: 'Senate Seats', value: '105', note: 'Appointed on PM advice; serve until age 75' },
        { label: 'Total Population (2026 est.)', value: '~41.8M', note: 'Statistics Canada estimate (2012 guide prints ~34M)' },
        { label: 'Next Election Cycle', value: 'Max 5 yrs', note: 'Fixed date: 3rd Monday in October (every 4 years)' }
    ],

    provincesAndTerritories: [
        {
            code: 'ON',
            name: 'Ontario',
            type: 'Province',
            region: 'Central Canada',
            capital: 'Toronto',
            premier: 'Doug Ford',
            party: 'PC',
            joined: '1867',
            highlights: 'Most populous province (~16.3M, >1/3 of Canada); Ottawa (national capital); 4 shared Great Lakes; Niagara Falls; white trillium.'
        },
        {
            code: 'QC',
            name: 'Quebec',
            type: 'Province',
            region: 'Central Canada',
            capital: 'Quebec City',
            premier: 'Paul St-Pierre Plamondon',
            party: 'PQ',
            joined: '1867',
            highlights: 'Largest province by area; Montreal (2nd largest French-speaking city globally); top producer of hydroelectricity & pulp/paper; fleur-de-lis; Civil Code.'
        },
        {
            code: 'BC',
            name: 'British Columbia',
            type: 'Province',
            region: 'West Coast',
            capital: 'Victoria',
            premier: 'Lorne Doerkson',
            party: 'BC Conservative',
            joined: '1871',
            highlights: 'Port of Vancouver (largest/busiest); Asia-Pacific gateway; ~600 provincial parks; forestry; Okanagan fruit & wine; mildest winter climate (Victoria).'
        },
        {
            code: 'AB',
            name: 'Alberta',
            type: 'Province',
            region: 'Prairie Provinces',
            capital: 'Edmonton',
            premier: 'Danielle Smith',
            party: 'UCP',
            joined: '1905',
            highlights: 'Largest oil & gas producer (oil sands); Banff National Park (oldest, 1885); Alberta Badlands fossils; cattle ranching; Rocky Mountains.'
        },
        {
            code: 'MB',
            name: 'Manitoba',
            type: 'Province',
            region: 'Prairie Provinces',
            capital: 'Winnipeg',
            premier: 'Wab Kinew',
            party: 'NDP',
            joined: '1870',
            highlights: 'First province to grant women the vote (1916); largest % Indigenous population among provinces; St. Boniface Francophone community; Ukrainian heritage.'
        },
        {
            code: 'SK',
            name: 'Saskatchewan',
            type: 'Province',
            region: 'Prairie Provinces',
            capital: 'Regina',
            premier: 'Scott Moe',
            party: 'Sask. Party',
            joined: '1905',
            highlights: 'Breadbasket of Canada (40% of arable farmland); world leader in potash & uranium; RCMP training academy (Depot Division) in Regina.'
        },
        {
            code: 'NS',
            name: 'Nova Scotia',
            type: 'Province',
            region: 'Atlantic Provinces',
            capital: 'Halifax',
            premier: 'Tim Houston',
            party: 'PC',
            joined: '1867',
            highlights: "Canada's Ocean Playground; Halifax East Coast naval base; Bay of Fundy (world's highest tides); Royal Nova Scotia International Tattoo; Viola Desmond."
        },
        {
            code: 'NB',
            name: 'New Brunswick',
            type: 'Province',
            region: 'Atlantic Provinces',
            capital: 'Fredericton',
            premier: 'Susan Holt',
            party: 'Liberal',
            joined: '1867',
            highlights: 'Only officially bilingual province; Acadian heritage; Loyalist city of Saint John; Moncton hub; Confederation Bridge link to PEI.'
        },
        {
            code: 'NL',
            name: 'Newfoundland and Labrador',
            type: 'Province',
            region: 'Atlantic Provinces',
            capital: "St. John's",
            premier: 'Tony Wakeham',
            party: 'PC',
            joined: '1949',
            highlights: "Oldest British colony; last province to join Confederation (1949); own time zone (30 min ahead of Atlantic); L'Anse aux Meadows Vikings."
        },
        {
            code: 'PE',
            name: 'Prince Edward Island',
            type: 'Province',
            region: 'Atlantic Provinces',
            capital: 'Charlottetown',
            premier: 'Rob Lantz',
            party: 'PC',
            joined: '1873',
            highlights: 'Smallest province by area & population; Birthplace of Confederation (1864); red soil, potatoes, lobster; Confederation Bridge; Anne of Green Gables.'
        },
        {
            code: 'NT',
            name: 'Northwest Territories',
            type: 'Territory',
            region: 'Northern Territories',
            capital: 'Yellowknife',
            premier: 'R.J. Simpson',
            party: 'Consensus',
            joined: '1870',
            highlights: 'Yellowknife ("Diamond Capital of North America"); Mackenzie River (longest in Canada, 4,200 km); Great Slave Lake.'
        },
        {
            code: 'YT',
            name: 'Yukon',
            type: 'Territory',
            region: 'Northern Territories',
            capital: 'Whitehorse',
            premier: 'Currie Dixon',
            party: 'Yukon Party',
            joined: '1898',
            highlights: 'Mount Logan (highest peak, 5,959 m); Klondike Gold Rush (1890s); coldest recorded Canadian temperature (-63°C at Snag, 1947).'
        },
        {
            code: 'NU',
            name: 'Nunavut',
            type: 'Territory',
            region: 'Northern Territories',
            capital: 'Iqaluit',
            premier: 'John Main',
            party: 'Consensus',
            joined: '1999',
            highlights: 'Created April 1, 1999; smallest population (~43,000); ~85% Inuit; Inuktitut first language in schools; Baffin Island; Alert settlement.'
        }
    ],

    oath: {
        en: `I swear (or affirm)
That I will be faithful
And bear true allegiance
To His Majesty King Charles the Third
King of Canada
His Heirs and Successors
And that I will faithfully observe
The laws of Canada
Including the Constitution
Which recognizes and affirms
The Aboriginal and treaty rights of
First Nations, Inuit and Métis peoples
And fulfil my duties
As a Canadian citizen.`,
        fr: `Je jure (ou j'affirme solennellement)
Que je serai fidèle
Et porterai sincère allégeance
À Sa Majesté le Roi Charles Trois
Roi du Canada
À ses héritiers et successeurs
Que j'observerai fidèlement
Les lois du Canada
Y compris la Constitution
Qui reconnaît et confirme les droits – ancestraux ou issus de traités –
Des Premières Nations, des Inuits et des Métis
Et que je remplirai loyalement
Mes obligations
De citoyen canadien.`
    },

    anthems: {
        oCanadaEn: [
            'O Canada!',
            'Our home and native land!',
            'True patriot love in all of us command.',
            'With glowing hearts we see thee rise,',
            'The True North strong and free!',
            'From far and wide, O Canada,',
            'We stand on guard for thee.',
            '',
            'God keep our land glorious and free!',
            'O Canada, we stand on guard for thee.',
            'O Canada, we stand on guard for thee.'
        ],
        oCanadaFr: [
            'Ô Canada!',
            'Terre de nos aïeux,',
            'Ton front est ceint de fleurons glorieux!',
            "Car ton bras sait porter l'épée,",
            'Il sait porter la croix!',
            'Ton histoire est une épopée',
            'Des plus brillants exploits.',
            'Et ta valeur, de foi trempée,',
            'Protégera nos foyers et nos droits.',
            'Protégera nos foyers et nos droits.'
        ],
        royalAnthem: [
            'God save our gracious King,',
            'Long live our noble King,',
            'God save the King!',
            'Send him victorious,',
            'Happy and glorious,',
            'Long to reign over us,',
            'God save the King!'
        ]
    },

    divisionOfPowers: [
        {
            level: 'Federal',
            leader: 'Prime Minister & Cabinet',
            items: ['National defence & military', 'Foreign policy & treaties', 'Citizenship & passports', 'Criminal law (Criminal Code)', 'Currency & banking', 'Interprovincial/international trade', 'Postal service & copyright']
        },
        {
            level: 'Provincial / Territorial',
            leader: 'Premier & Cabinet',
            items: ['Education & universities', 'Health care (hospitals & Medicare)', 'Natural resources & forestry', 'Highways & driver licensing', 'Property & civil rights', 'Municipal institutions']
        },
        {
            level: 'Shared',
            leader: 'Federal + Provincial',
            items: ['Agriculture', 'Immigration', 'Environment & pensions (shared areas)']
        },
        {
            level: 'Municipal (Local)',
            leader: 'Mayor / Reeve & Council',
            items: ['Water, sewage & garbage', 'Snow clearing & local roads', 'Firefighting & local police', 'Public transit & parks', 'Libraries & zoning bylaws']
        }
    ],

    billSteps: [
        { step: 1, title: 'First Reading', desc: 'The bill is introduced and printed for review in the House of Commons.' },
        { step: 2, title: 'Second Reading', desc: 'MPs debate the main principle and purpose of the bill.' },
        { step: 3, title: 'Committee Stage', desc: 'A parliamentary committee studies the bill closely, hears experts, and may suggest amendments.' },
        { step: 4, title: 'Report Stage', desc: 'MPs consider and vote on any amendments proposed by the committee.' },
        { step: 5, title: 'Third Reading', desc: 'Final debate and vote in the House of Commons.' },
        { step: 6, title: 'Senate Review', desc: 'The Senate repeats a similar reading and committee process ("sober second thought").' },
        { step: 7, title: 'Royal Assent', desc: 'The Governor General signs the bill on behalf of the King — it officially becomes law!' }
    ],

    timeline: [
        { year: '1215', title: 'Magna Carta', desc: 'Great Charter of Freedoms establishes rule of law heritage.' },
        { year: '1000 CE', title: 'Vikings Reach Canada', desc: "Norse settlement at L'Anse aux Meadows, Newfoundland." },
        { year: '1497', title: 'John Cabot', desc: "First European to draw a map of Canada's East (Atlantic) coast." },
        { year: '1534–42', title: 'Jacques Cartier', desc: "Explores St. Lawrence; records Iroquoian word 'kanata' (village)." },
        { year: '1608', title: 'Quebec City Founded', desc: 'Samuel de Champlain establishes fortress in New France.' },
        { year: '1670', title: "Hudson's Bay Company", desc: 'Granted royal charter over Hudson Bay watershed fur trade.' },
        { year: '1759', title: 'Plains of Abraham', desc: 'British defeat French forces outside Quebec City.' },
        { year: '1763', title: 'Royal Proclamation', desc: 'Recognizes Indigenous territorial rights and establishes British governance.' },
        { year: '1774', title: 'Quebec Act', desc: 'Protects Catholic religion and French civil law alongside British criminal law.' },
        { year: '1791', title: 'Constitutional Act', desc: 'Divides Province of Quebec into Upper Canada and Lower Canada with elected assemblies.' },
        { year: '1793 / 1833', title: 'Abolition of Slavery', desc: 'Upper Canada first move (Simcoe, 1793); abolished across British Empire (1833).' },
        { year: '1812–15', title: 'War of 1812', desc: 'Brock, Tecumseh, Laura Secord & de Salaberry defend Canada from U.S. invasion.' },
        { year: '1847–49', title: 'Responsible Government', desc: 'Nova Scotia, then La Fontaine & Baldwin win executive accountability to elected assemblies.' },
        { year: '1867', title: 'Confederation (July 1)', desc: 'ON, QC, NB & NS unite under BNA Act; Sir John A. Macdonald becomes first PM.' },
        { year: '1885', title: 'CPR Completed', desc: 'Last Spike driven, linking Canada by rail from coast to coast.' },
        { year: '1916–18', title: "Women's Suffrage", desc: 'Manitoba leads provinces (1916); most women win federal vote (1917–18).' },
        { year: '1917', title: 'Battle of Vimy Ridge', desc: 'All 4 Canadian divisions fight together on April 9; defining moment of nationhood.' },
        { year: '1929', title: 'Persons Case', desc: 'Famous Five win legal recognition of women as "persons" eligible for Senate.' },
        { year: '1944', title: 'D-Day (June 6)', desc: '15,000 Canadians storm Juno Beach; Canada later liberates the Netherlands.' },
        { year: '1949', title: 'Newfoundland Joins', desc: 'Becomes Canada’s 10th province (last province to enter Confederation).' },
        { year: '1965', title: 'Maple Leaf Flag', desc: 'Raised for the first time on Parliament Hill on February 15.' },
        { year: '1969', title: 'Official Languages Act', desc: 'Guarantees equality of English and French across federal institutions.' },
        { year: '1980', title: 'O Canada Official', desc: 'Proclaimed national anthem (updated to "in all of us command" in Jan 2018).' },
        { year: '1982', title: 'Constitution & Charter', desc: 'Constitution patriated; Canadian Charter of Rights and Freedoms entrenched.' },
        { year: '1999', title: 'Nunavut Created', desc: 'Established on April 1 as Canada’s third territory.' },
        { year: '2020', title: 'CUSMA / USMCA', desc: 'Replaces NAFTA as modernized Canada–U.S.–Mexico trade agreement.' },
        { year: '2021', title: 'Oath Update & Sept 30', desc: 'First Nations, Inuit & Métis added to Oath; Truth & Reconciliation Day created.' },
        { year: '2025', title: '343 Seats & Bill C-3', desc: 'House expands to 343 ridings; Mark Carney becomes PM; Bill C-3 updates descent law (Dec 15).' },
        { year: '2026', title: '31st Governor General', desc: 'Louise Arbour sworn in as Governor General on June 8, 2026.' }
    ],

    resources: [
        {
            title: 'Discover Canada (Official Guide)',
            desc: 'Read online, download the PDF/eBook, or listen to the official IRCC audio guide.',
            url: 'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/discover-canada.html',
            icon: 'fa-book-open',
            badge: 'Official IRCC'
        },
        {
            title: 'Citizenship Test Information',
            desc: 'Official rules for online testing, ID requirements, attempts, and scheduling.',
            url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/become-canadian-citizen/citizenship-test.html',
            icon: 'fa-clipboard-check',
            badge: 'Official IRCC'
        },
        {
            title: 'Oath of Citizenship',
            desc: 'Official English and French wording and ceremony details from Canada.ca.',
            url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/become-canadian-citizen/citizenship-ceremony/oath.html',
            icon: 'fa-feather-pointed',
            badge: 'Official IRCC'
        },
        {
            title: 'Parliament of Canada (LEGISinfo)',
            desc: 'Explore current Members of Parliament, Senators, and bills in the 45th Parliament.',
            url: 'https://www.ourcommons.ca/',
            icon: 'fa-building-columns',
            badge: 'Parliament'
        },
        {
            title: 'Elections Canada',
            desc: 'Check voter registration, find your riding, and review federal voting procedures.',
            url: 'https://www.elections.ca/',
            icon: 'fa-check-to-slot',
            badge: 'Independent'
        },
        {
            title: 'Council of the Federation (Premiers)',
            desc: 'Verify current provincial and territorial Premiers directly from the official council.',
            url: 'https://www.canadaspremiers.ca/',
            icon: 'fa-map',
            badge: 'Official'
        }
    ]
};
