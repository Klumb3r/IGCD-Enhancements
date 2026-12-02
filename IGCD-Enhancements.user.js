// ==UserScript==
// @name         IGCD Enhancements
// @version      4.0.1
// @updateURL    https://raw.githubusercontent.com/Klumb3r/IGCD-Enhancements/main/IGCD-Enhancements.user.js
// @downloadURL  https://raw.githubusercontent.com/Klumb3r/IGCD-Enhancements/main/IGCD-Enhancements.user.js
// @author       Klumb3r
// @description  Shows logo, several links are now clickable, and adds external links to game pages
// @match        *://*.igcd.net/*
// @connect      raw.githubusercontent.com
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// ==/UserScript==

(function() {
    'use strict';

    // Remove accents and specific characters from a string
    const removeAccents = (text) => text.normalize('NFD').replace(/[\u0300-\u036fĐđĆć]/g, (match) => ({ 'Đ': 'D', 'đ': 'd', 'Ć': 'C', 'ć': 'c' }[match] || ''));

    // Normalize text for search URLs (remove accents and replace spaces with hyphens)
    const normalizeForSearch = (text) => removeAccents(text).trim().replace(/\s+/g, '+').replace(/&/g, '%26');

    // Normalize interface labels so page features work in English and French.
    const normalizeUiLabel = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
    const uiLabelEquals = (text, labels) => labels.some(label => {
        const value = normalizeUiLabel(text).replace(/:$/, '');
        const expected = normalizeUiLabel(label).replace(/:$/, '');
        return value === expected;
    });
    const uiLabelStartsWith = (text, labels) => labels.some(label => {
        const value = normalizeUiLabel(text);
        const expected = normalizeUiLabel(label);
        return value.startsWith(expected);
    });
    const findBoldUiLabel = (labels) => Array.from(document.querySelectorAll('b')).find(bold => uiLabelStartsWith(bold.textContent, labels));

    // Make IDs, ordered by numeric ID (not by country or make name)
    const makeIds = {
        "ACMAT": 1,
        "Aérospatiale": 2,
        "Aixam": 3,
        "Alpine": 4,
        "Citroën": 5,
        "Made for Game": 6,
        "Ford": 7,
        "unknown": 8,
        "Chevrolet": 9,
        "Nissan": 10,
        "Toyota": 11,
        "Honda": 12,
        "Dodge": 13,
        "Mercedes-Benz": 14,
        "BMW": 15,
        "Volkswagen": 16,
        "Porsche": 17,
        "Ferrari": 18,
        "Mitsubishi": 19,
        "Mazda": 21,
        "Audi": 22,
        "Lamborghini": 23,
        "Subaru": 25,
        "Star Wars": 26,
        "Renault": 27,
        "Cadillac": 28,
        "Suzuki": 30,
        "Peugeot": 31,
        "Hot Wheels": 32,
        "Fiat": 34,
        "McLaren": 35,
        "GMC": 36,
        "Lotus": 37,
        "Aston Martin": 38,
        "Jeep": 39,
        "Volvo": 40,
        "Pontiac": 41,
        "Jaguar": 42,
        "Alfa Romeo": 43,
        "GAZ": 45,
        "Opel": 46,
        "Chrysler": 47,
        "Land-Rover": 48,
        "Yamaha": 49,
        "Race Car": 50,
        "Hyundai": 51,
        "AM General": 52,
        "Plymouth": 53,
        "Kawasaki": 54,
        "Lancia": 55,
        "Buick": 56,
        "Peterbilt": 57,
        "Lincoln": 58,
        "MAN": 59,
        "LEGO": 60,
        "Lexus": 61,
        "Caterpillar": 62,
        "Hummer": 63,
        "Boeing": 64,
        "International": 65,
        "Ducati": 66,
        "Harley-Davidson": 67,
        "General Dynamics": 68,
        "Bugatti": 69,
        "MINI": 70,
        "Pagani": 71,
        "Kenworth": 72,
        "Isuzu": 73,
        "Freightliner": 74,
        "Mack": 75,
        "Uralvagonzavod": 76,
        "Bentley": 77,
        "International Harvester": 78,
        "Austin": 79,
        "Maserati": 80,
        "VAZ": 81,
        "Willys": 82,
        "Scania": 83,
        "FMC": 84,
        "Shelby": 85,
        "Mercury": 87,
        "Custom Made": 88,
        "UAZ": 89,
        "Fisher": 90,
        "Acura": 91,
        "Mercedes-AMG": 92,
        "Koenigsegg": 93,
        "Skoda": 94,
        "Škoda": 94,
        "Krupp": 95,
        "Piaggio": 96,
        "Oldsmobile": 97,
        "Daimler-Benz": 98,
        "KTM": 99,
        "Bell": 100,
        "Dune Buggy": 101,
        "Iveco": 102,
        "TVR": 103,
        "ZiL": 104,
        "Daihatsu": 105,
        "EMD": 108,
        "Lada": 110,
        "Datsun": 111,
        "Henschel": 112,
        "Holden": 113,
        "Infiniti": 115,
        "RUF": 116,
        "AMC": 117,
        "John Deere": 118,
        "Rolls-Royce": 119,
        "Norinco": 120,
        "Seat": 121,
        "Krauss-Maffei": 122,
        "DAF": 124,
        "Mitsubishi Fuso": 125,
        "Claas": 126,
        "Triumph": 129,
        "Lockheed": 130,
        "Vauxhall": 132,
        "Spark": 133,
        "Hanomag": 134,
        "Saleen": 135,
        "Checker": 136,
        "McDonnell Douglas": 137,
        "Oshkosh": 138,
        "AEC": 139,
        "Kia": 141,
        "KhPZ": 142,
        "Tesla": 143,
        "Abarth": 144,
        "Kirov": 145,
        "Ural": 146,
        "Komatsu": 147,
        "ChKZ": 148,
        "MG": 149,
        "Grumman": 150,
        "Sikorsky": 151,
        "Williams": 154,
        "Vickers-Armstrongs": 156,
        "Hino": 157,
        "KamAZ": 158,
        "White": 159,
        "Alkett": 160,
        "SAAB": 161,
        "Aprilia": 162,
        "ZiS": 163,
        "GM": 164,
        "Leyland": 165,
        "Rover": 166,
        "Trabant": 168,
        "Scion": 169,
        "Mil": 170,
        "ChTZ": 171,
        "Mikoyan-Gurevich": 173,
        "Caterham": 174,
        "Morris": 176,
        "smart": 177,
        "MAZ": 178,
        "Massey Ferguson": 180,
        "Fendt": 181,
        "Nismo": 182,
        "MV Agusta": 183,
        "American Locomotive Company": 184,
        "SRT": 185,
        "North American": 186,
        "Dallara": 187,
        "Messerschmitt": 188,
        "Meyers Manx": 189,
        "Moskvitch": 190,
        "Case IH": 191,
        "GE": 192,
        "RAM": 193,
        "Cessna": 194,
        "Panoz": 195,
        "Grumman-Olson": 196,
        "Liebherr": 197,
        "MCI": 198,
        "Eunos": 199,
        "Omsktransmash": 200,
        "Tatra": 201,
        "Morgan": 202,
        "Lockheed Martin": 203,
        "Studebaker": 204,
        "Polaris": 205,
        "ARE": 206,
        "ZAZ": 207,
        "De Tomaso": 208,
        "Büssing-NAG": 209,
        "Nuffield": 210,
        "Rheinmetall": 211,
        "Panhard": 212,
        "Hitachi": 213,
        "HSV": 214,
        "UZTM": 215,
        "Douglas": 216,
        "Western Star": 217,
        "Chenowth": 218,
        "Clark": 220,
        "Red Bull": 221,
        "United Defense": 222,
        "AC": 223,
        "Polski Fiat": 225,
        "New Holland": 226,
        "Lola": 227,
        "Dacia": 228,
        "FSO": 230,
        "Kurganmashzavod": 232,
        "Baldwin Locomotive Works": 233,
        "Hennessey": 235,
        "Bedford": 236,
        "Pierce": 237,
        "Sukhoi": 238,
        "DEMAG": 239,
        "Lenco": 240,
        "Eurocopter": 241,
        "American Car and Foundry": 243,
        "Hyster": 244,
        "Efini": 245,
        "Winnebago": 246,
        "Deutz-Fahr": 247,
        "Benetton": 248,
        "Sauber": 249,
        "Cadillac Gage": 250,
        "Alvis": 251,
        "Daewoo": 252,
        "JCB": 253,
        "Fleetwood": 254,
        "Ginetta": 256,
        "Ariel": 257,
        "Airbus": 258,
        "Bombardier": 259,
        "Saturn": 260,
        "VgTZ": 261,
        "Seagrave": 262,
        "GIAT": 264,
        "Jordan": 265,
        "Spyker": 266,
        "Radical": 267,
        "Detroit Tank Arsenal": 268,
        "KBP": 269,
        "Ikarus": 270,
        "Indian": 271,
        "E-Z-Go": 273,
        "British Rail": 275,
        "Blue Bird": 276,
        "Vickers": 277,
        "IMI": 278,
        "Junkers": 280,
        "Kurgan": 281,
        "Zenvo": 282,
        "Dassault": 283,
        "Neoplan": 284,
        "BAE Systems": 285,
        "Mitsuoka": 286,
        "Noble": 287,
        "Motovilikha": 288,
        "Almaz-Antey": 289,
        "Minardi": 290,
        "Daimler": 291,
        "W Motors": 292,
        "Auto Union": 293,
        "Dino": 294,
        "Rockwell": 295,
        "LTI": 296,
        "Hudson": 297,
        "Vulcan Foundry": 298,
        "Malyshev": 299,
        "Italdesign": 300,
        "BMM": 301,
        "Bimota": 302,
        "Focke-Wulf": 303,
        "ČKD": 304,
        "Northrop": 305,
        "Setra": 306,
        "Pressed Steel Car Company": 307,
        "Valtra": 308,
        "MD Helicopters": 309,
        "Avia": 310,
        "VeilSide": 311,
        "Tupolev": 312,
        "Siemens": 313,
        "Supermarine": 314,
        "American LaFrance": 315,
        "Bajaj": 316,
        "Northrop Grumman": 317,
        "Husqvarna": 318,
        "Mugen": 319,
        "RAF": 320,
        "Bristol": 321,
        "Nakajima": 322,
        "Autocar": 323,
        "Warhammer 40,000": 324,
        "MIAG": 325,
        "Orion": 326,
        "Fiat-Ansaldo": 327,
        "Divco": 328,
        "FSC": 329,
        "Landsverk": 330,
        "Fairchild-Republic": 331,
        "Bowler": 332,
        "Case": 333,
        "Marussia": 334,
        "DATP": 335,
        "Tyrrell": 336,
        "Utilimaster": 338,
        "IZh": 339,
        "KhTZ": 340,
        "Marcopolo": 341,
        "Antonov": 342,
        "Hawker": 343,
        "Eagle": 344,
        "Arrows": 345,
        "RE-Amemiya": 346,
        "KrAZ": 347,
        "Uraltransmash": 348,
        "English Electric": 349,
        "Ilyushin": 350,
        "Trans FX": 352,
        "Reynard": 353,
        "TRD": 354,
        "Skoda-LIAZ": 356,
        "Steyr": 357,
        "Manitou": 358,
        "Ligier": 359,
        "Rogers Locomotive Works": 361,
        "de Havilland Canada": 362,
        "Doncaster Works": 363,
        "Mine's": 364,
        "Tata": 365,
        "Van Hool": 366,
        "Ansaldo": 367,
        "Gumpert": 368,
        "Maybach": 369,
        "Ultima": 370,
        "Hägglunds": 371,
        "OTO-Melara": 372,
        "IDF": 373,
        "Curtiss-Wright": 374,
        "Venturi": 375,
        "SSC": 377,
        "New Flyer": 378,
        "Piper": 380,
        "Newport News Shipbuilding": 381,
        "Brabham": 382,
        "Duesenberg": 383,
        "Vector": 384,
        "Donkervoort": 385,
        "NABI": 386,
        "PAZ": 387,
        "Hoonigan": 388,
        "BYD": 389,
        "Marcos": 390,
        "Dongfeng": 391,
        "Lister": 392,
        "Dennis": 393,
        "Aveling-Barford": 394,
        "Nibelungenwerk": 395,
        "Tokyu": 396,
        "Bolshevik": 397,
        "MMZ": 398,
        "GM Allison": 399,
        "AMX": 400,
        "Rimac": 401,
        "Yakovlev": 402,
        "Vought": 403,
        "Austin-Healey": 404,
        "De Soto": 405,
        "Nissan Diesel": 406,
        "Bobcat": 407,
        "Tadano Faun": 408,
        "Republic": 409,
        "E-One": 410,
        "Proton": 411,
        "Zündapp": 412,
        "Mosler": 413,
        "Izhorsky": 415,
        "Can-Am": 416,
        "Koenig Specials": 418,
        "Chaparral": 419,
        "Humber": 420,
        "FPV": 421,
        "Farmall": 422,
        "Yugo": 423,
        "Metropolitan Carriage": 424,
        "Terradyne": 425,
        "Wiesmann": 427,
        "Somua": 428,
        "Fokker": 429,
        "Bath Iron Works": 430,
        "Blohm & Voss": 431,
        "Prost": 432,
        "Spoon": 433,
        "Amuse": 434,
        "Ascari": 435,
        "Hotchkiss": 436,
        "STZ": 437,
        "Bofors": 438,
        "Heinkel": 439,
        "Bell Boeing": 440,
        "Dornier": 441,
        "Jimco": 442,
        "Reliant": 443,
        "IFA": 444,
        "Autozam": 445,
        "HKS": 446,
        "Packard": 447,
        "Pacific Car and Foundry": 448,
        "Apollo": 450,
        "CAIO": 451,
        "Challenger": 452,
        "Goodyear": 453,
        "Brabus": 454,
        "BAR": 455,
        "Montreal Locomotive Works": 456,
        "Lima Locomotive Works": 457,
        "Royal Ordnance Factory": 458,
        "Beechcraft": 459,
        "de Havilland": 460,
        "Thyssen Henschel": 461,
        "Geo": 462,
        "Gemballa": 463,
        "Harland and Wolff": 464,
        "Sterling": 466,
        "Deutsche Eisenwerke": 467,
        "ZiU": 468,
        "Baukommando Becker": 469,
        "Nash": 470,
        "Toro Rosso": 471,
        "Zastava": 472,
        "NASA": 473,
        "Local Motors": 474,
        "Hongqi": 475,
        "YaAZ": 476,
        "Scuderia Cameron Glickenhaus": 477,
        "Inner Mongolia First Machinery": 478,
        "Learjet": 479,
        "Sopwith": 480,
        "ASL": 484,
        "Alvis Vickers": 485,
        "Wright": 486,
        "MTZ": 487,
        "Metro-Cammell": 488,
        "BAC": 489,
        "Horch": 491,
        "Sauber-Mercedes": 492,
        "Allis-Chalmers": 494,
        "RWB": 495,
        "GTA": 496,
        "Zetor": 497,
        "Pininfarina": 498,
        "Prince": 499,
        "Callaway": 500,
        "Tommy Kaira": 501,
        "Tucker": 503,
        "Eisenwerk Weserhütte": 504,
        "Vomag": 505,
        "Kompressor": 506,
        "Geely": 507,
        "Kamov": 508,
        "Swiss Locomotive and Machine Works": 509,
        "Club Car": 510,
        "Expertise": 511,
        "Wartburg": 512,
        "Tom's": 513,
        "Tamiya": 514,
        "Cagiva": 516,
        "NSU": 517,
        "White-Freightliner": 519,
        "Kässbohrer": 520,
        "Sisu": 521,
        "BRC and W": 522,
        "Kubota": 523,
        "LiAZ": 524,
        "FAMO": 525,
        "Haas": 526,
        "Embraer": 527,
        "Brooklyn Navy Yard": 528,
        "Panther": 529,
        "Flxible": 530,
        "Iso": 531,
        "Volvo BM": 532,
        "REO": 533,
        "Krasnoye-Sormovo": 535,
        "Barris Kustom Industries": 536,
        "Reumech OMC": 537,
        "Shanghai-Volkswagen": 539,
        "Lindner": 540,
        "Wuling": 541,
        "Rezvani": 543,
        "Roman": 545,
        "Sevmash": 546,
        "Zodiac": 547,
        "Eurofighter": 548,
        "Auburn": 549,
        "Cord": 550,
        "LAZ": 553,
        "Oreca": 554,
        "Krone": 555,
        "Swindon Works": 556,
        "St. Louis Car Company": 557,
        "ČKD Tatra": 558,
        "New York Shipbuilding Corporation": 559,
        "Pescarolo Sport": 560,
        "Autobianchi": 561,
        "Praga": 562,
        "ZTS": 563,
        "LDV": 564,
        "Footwork": 565,
        "Grove": 566,
        "Top Secret": 567,
        "Ferguson": 568,
        "Shaanxi": 569,
        "Ostbau Werke": 570,
        "Force India": 571,
        "Zavod No. 185": 572,
        "FAW-Volkswagen": 573,
        "Adiputro": 574,
        "Walt Disney Imagineering": 575,
        "Polikarpov": 576,
        "Metrowagonmash": 577,
        "Shenyang": 578,
        "Benz": 579,
        "Prevost": 583,
        "Stewart and Stevenson": 584,
        "KB Tochmash": 586,
        "Orange County Choppers": 587,
        "Rosenbauer": 588,
        "Temsa": 589,
        "Lamborghini-Trattori": 590,
        "Changan": 592,
        "Nippon Sharyo": 593,
        "Luhanskteplovoz": 594,
        "Budd": 596,
        "Yokosuka Naval Arsenal": 597,
        "Kinki Sharyo": 598,
        "Baltic Shipyard": 599,
        "Naval Group": 600,
        "Rambler": 602,
        "Rinspeed": 603,
        "Rock Island Arsenal": 604,
        "DJM Motorsport": 605,
        "NovaBus": 606,
        "Solaris": 607,
        "Alexander Dennis": 608,
        "Nexter": 609,
        "Boeing-Stearman": 613,
        "Pitts": 614,
        "GEC Alsthom": 616,
        "Ingalls Shipbuilding": 617,
        "Nikolayev Shipyard": 618,
        "Kure Naval Arsenal": 619,
        "Hunslet": 621,
        "William Foster and Co": 622,
        "Imperial": 623,
        "Peel": 625,
        "Nihon Nainenki": 626,
        "GKN Defence": 627,
        "ROPA": 629,
        "AMO": 630,
        "Shell": 631,
        "Russo-Balt": 632,
        "Luftschiffbau Zeppelin": 633,
        "Higgins": 634,
        "Boeing-Vertol": 635,
        "Kolomensky Zavod": 636,
        "RVR": 637,
        "Consolidated": 638,
        "Crewe Works": 639,
        "Bethlehem Steel": 640,
        "Stewart": 641,
        "Dome": 642,
        "TUG": 643,
        "Yale": 644,
        "MÁVAG": 645,
        "IMZ": 646,
        "Innocenti": 647,
        "Star": 648,
        "Busscar": 649,
        "TM Racing": 651,
        "Metalmoro": 652,
        "Powell Street Railway Company": 653,
        "Rostselmash": 654,
        "Mercedes-Maybach": 655,
        "Aero Vodochody": 657,
        "Gloster": 658,
        "Lavochkin": 659,
        "Aichi": 660,
        "Westland": 661,
        "CCC": 662,
        "Hyundai Rotem": 665,
        "Mahindra": 666,
        "Ansaldo-Fiat": 667,
        "PZInż": 668,
        "West Coast Choppers": 669,
        "SsangYong": 670,
        "Tatuus": 671,
        "Morris-Commercial": 672,
        "Jelcz": 673,
        "Tofas": 674,
        "Holmer": 675,
        "Haval": 676,
        "DeBerti": 677,
        "MaK": 678,
        "Weiss Manfréd": 679,
        "Boeing-Sikorsky": 680,
        "Albatros": 681,
        "General Atomics": 682,
        "LEW Hennigsdorf": 683,
        "Optare": 685,
        "KME": 686,
        "Proto Motors": 687,
        "Gillig": 688,
        "MOWAG": 689,
        "Krauss-Maffei Wegmann": 690,
        "HAMM": 691,
        "ARTEC": 692,
        "Yoshimura": 693,
        "Barkas": 694,
        "Lorraine": 696,
        "Grimme": 697,
        "Ursus": 699,
        "Ponsse": 700,
        "British Aerospace": 701,
        "Shanghai-Buick": 702,
        "Liberty Walk": 704,
        "Ringbrothers": 705,
        "Breda": 706,
        "Matchbox": 707,
        "Aérospatiale/BAC": 708,
        "Jiangnan Shipyard": 709,
        "Valmet": 710,
        "Gillet": 711,
        "Schlesser": 712,
        "Blitz": 714,
        "Edsel": 715,
        "Riley": 716,
        "Fisker": 718,
        "Pierce-Arrow": 719,
        "Factory Five": 720,
        "Hymer": 721,
        "Diamond T": 722,
        "Hanomag-Henschel": 723,
        "Still": 725,
        "Ottawa": 729,
        "Roewe": 730,
        "JLG": 731,
        "ARL": 732,
        "General Motors Diesel": 735,
        "Arash": 736,
        "Oxbo": 738,
        "Chengdu": 739,
        "California Street Cable Railroad": 740,
        "Maschinenbau-Gesellschaft Karlsruhe": 741,
        "Sea Doo": 742,
        "AgustaWestland": 743,
        "Naval Special Warfare": 744,
        "Pilatus": 745,
        "Airco": 746,
        "SPAD": 747,
        "Nieuport": 748,
        "Short": 749,
        "AEG": 750,
        "Almaz Shipbuilding Company": 751,
        "ADtranz": 752,
        "Antonio Carraro": 753,
        "Federal Shipbuilding and Drydock Company": 754,
        "Armstrong Whitworth": 755,
        "Kaiser Jeep": 756,
        "Otokar": 757,
        "Scammell": 758,
        "Taylor-Dunn": 759,
        "Neobus": 760,
        "Karosa": 761,
        "Moto Guzzi": 762,
        "Fordson": 764,
        "Albion": 765,
        "Forest River": 766,
        "Howe and Howe Technologies": 768,
        "Force Protection Industries": 769,
        "Marmon-Herrington": 771,
        "Suter Racing": 772,
        "FAW Jiefang": 773,
        "Panavia": 774,
        "FAW-Toyota": 775,
        "NIO": 776,
        "Genesis": 777,
        "Extra": 778,
        "Avro": 779,
        "Alstom": 780,
        "Kyushu": 781,
        "Fuji Heavy Industries": 782,
        "Arado": 783,
        "John Brown & Company": 784,
        "Hudong-Zhonghua Shipbuilding": 785,
        "Harbin": 786,
        "Arsenal de Brest": 787,
        "Germaniawerft": 788,
        "Willys-Overland": 789,
        "Iveco-Ford": 790,
        "Saviem": 791,
        "MCW": 794,
        "LZA": 795,
        "Norton": 796,
        "Scott Schwalbe": 797,
        "Stutz": 798,
        "Rába": 799,
        "Gulf Stream": 800,
        "Zavod No. 37": 801,
        "Engesa": 802,
        "Westward": 803,
        "Kalmar": 804,
        "Bertone": 805,
        "LTZ": 806,
        "Second Machine Industry Bureau": 808,
        "Vörsteiner": 810,
        "BOMAG": 813,
        "Savage Rivale": 814,
        "Hürlimann": 815,
        "Mazzanti": 816,
        "Arrinera": 817,
        "LuAZ": 818,
        "Zamboni": 819,
        "HDT": 820,
        "Landini": 821,
        "DIRTcar": 822,
        "FAW-Audi": 824,
        "Chris-Craft": 825,
        "Brush Traction": 827,
        "Alekseyev": 828,
        "Brighton Works": 829,
        "NOHAB": 830,
        "Lynx": 831,
        "Craftsman": 832,
        "Opera Performance": 833,
        "Jensen": 834,
        "Cizeta": 835,
        "Westfield": 836,
        "Courage": 838,
        "Votkinsky Zavod": 839,
        "Magirus-Deutz": 840,
        "Kyosho": 841,
        "BAW": 842,
        "TAM": 844,
        "Link-Belt": 845,
        "Oscar Mayer": 846,
        "Thomas Built": 847,
        "Chery": 848,
        "FSM": 849,
        "Moriwaki": 851,
        "MIT": 852,
        "Iran Khodro": 853,
        "EBR": 855,
        "HRC": 856,
        "PPS": 858,
        "Textron Marine and Land Systems": 860,
        "Batignolles-Châtillon": 861,
        "Borsig": 863,
        "Arctic Cat": 864,
        "DS": 865,
        "Cupra": 866,
        "ABT": 867,
        "Lynk & Co": 868,
        "VARZ": 869,
        "Hughes": 870,
        "Robert Stephenson and Company": 871,
        "Handley Page": 872,
        "H.K. Porter": 873,
        "Alsthom": 874,
        "Berliner Maschinenbau": 875,
        "Robinson": 876,
        "Altoona Works": 877,
        "Severnaya Verf": 878,
        "Zeekr": 879,
        "SAIC-Buick": 880,
        "BMW-Brilliance": 881,
        "Euclid": 882,
        "Itasca": 883,
        "Van Diemen": 884,
        "YES!": 885,
        "March": 886,
        "Simca": 887,
        "Saurer": 889,
        "AB Flug": 890,
        "Foose": 891,
        "Navair": 892,
        "Monaco": 893,
        "Samsung": 894,
        "Maruti": 895,
        "IAI": 896,
        "Mercedes": 897,
        "KAvZ": 900,
        "Bucher": 902,
        "Irisbus": 903,
        "SPA": 904,
        "ATEK": 905,
        "Patria": 906,
        "Rigitrac": 907,
        "AlphaTauri": 909,
        "OBRUM": 910,
        "Jungheinrich": 912,
        "Great Wall": 913,
        "Scania-Vabis": 914,
        "Changhe": 915,
        "Dongfeng-Honda": 916,
        "Puma": 918,
        "Rivian": 919,
        "McDonnell": 920,
        "Mattel": 921,
        "SAFE Boats": 922,
        "Mare Island Naval Shipyard": 924,
        "CAF": 925,
        "Agusta": 926,
        "Yarrow Shipbuilders": 927,
        "Yantar Shipyard": 928,
        "Maizuru Naval Arsenal": 929,
        "Forze": 931,
        "Wolseley": 932,
        "Boyertown": 934,
        "OM": 935,
        "Jawa": 936,
        "Caparo": 937,
        "Cooper": 938,
        "Jiefang": 939,
        "Larrousse": 940,
        "Borgward": 941,
        "Penske": 944,
        "Berliet": 945,
        "Workhorse": 946,
        "Buell": 947,
        "SOR": 948,
        "Commer": 950,
        "Fiat-SPA": 951,
        "KMZ": 952,
        "Devon": 953,
        "AC Schnitzer": 954,
        "MCR": 955,
        "DKW": 956,
        "Cunningham": 957,
        "Bucyrus-Erie": 958,
        "Tyco": 959,
        "Fujitsubo": 960,
        "JUN": 961,
        "Bond": 962,
        "Caterham-Lola": 963,
        "Comintern": 965,
        "Bumar-Labedy": 967,
        "Schopf": 968,
        "Gas Gas": 969,
        "Same": 970,
        "VDL": 972,
        "Energica": 973,
        "VUHL": 974,
        "Porsche-Diesel": 975,
        "MZKT": 976,
        "AAI": 977,
        "Kirovets": 978,
        "Mygale": 979,
        "Kalex": 980,
        "Magni": 981,
        "Mr. Martini": 982,
        "ZSD": 983,
        "Weaver Customs": 986,
        "Polestar": 987,
        "CIO": 988,
        "ATS": 989,
        "Cougar": 992,
        "Hawker Siddeley": 993,
        "Gee Bee": 994,
        "Fairey": 995,
        "Gotha": 996,
        "Race Boat": 998,
        "Fore River Shipyard": 999,
        "Bufori": 1001,
        "IMV": 1004,
        "Vagonka Studenka": 1005,
        "SAIC-Volkswagen": 1006,
        "Beijing Mercedes-Benz": 1007,
        "GAC Honda": 1008,
        "SAIC-Cadillac": 1009,
        "Hillman": 1010,
        "White-GMC": 1013,
        "Ruston-Bucyrus": 1014,
        "Phänomen": 1016,
        "Delahaye": 1017,
        "Steyr-Puch": 1020,
        "Watson": 1021,
        "Alfa Leisure": 1022,
        "Kässbohrer Setra": 1024,
        "Spada Vetture Sport": 1025,
        "Pegaso": 1026,
        "Sungri": 1027,
        "De Dion-Bouton": 1028,
        "Lanchester": 1029,
        "ERF": 1030,
        "NOB": 1031,
        "IEMZ Kupol": 1032,
        "5zigen": 1033,
        "NIMR": 1034,
        "BDR": 1035,
        "KhZTM": 1036,
        "VOP": 1037,
        "Artega": 1039,
        "Dartz": 1040,
        "FAMH": 1041,
        "Hindustan": 1042,
        "Bührer": 1043,
        "Amazone": 1044,
        "Doosan": 1045,
        "Deutz": 1046,
        "Sampo Rosenlew": 1047,
        "SARD": 1049,
        "Big Bud": 1051,
        "SMG": 1052,
        "Clyde Engineering": 1053,
        "FAMOS": 1054,
        "Exomotive": 1056,
        "McCormick": 1057,
        "Dongfeng-Citroën": 1058,
        "Ferrara": 1059,
        "Alsthom/Francorail-MTE": 1061,
        "Chantiers de l'Atlantique": 1062,
        "Chernomorsky Shipyard": 1063,
        "Wilbur": 1064,
        "Martin": 1065,
        "Rogers, Ketchum & Grosvenor": 1066,
        "Deutsche Reichsbahn": 1067,
        "Petlyakov": 1068,
        "Fincantieri": 1069,
        "Sasebo Naval Arsenal": 1070,
        "Admiralty Shipyards": 1071,
        "Convair": 1072,
        "Blohm+Voss": 1073,
        "Kockums": 1074,
        "William Cramp & Sons": 1075,
        "Bohai Shipyard": 1077,
        "GMA": 1080,
        "Airbus Helicopters": 1081,
        "Li": 1082,
        "Ski-Doo": 1083,
        "Royal Arsenal": 1085,
        "Multicar": 1086,
        "HPA Motorsports": 1087,
        "Allard": 1088,
        "Trial": 1089,
        "Herbst Smith": 1090,
        "Forti": 1091,
        "Palmer": 1092,
        "Laffly": 1093,
        "Miller": 1096,
        "Stoewer": 1097,
        "Jenatzy": 1098,
        "Pacific": 1099,
        "Schichau": 1100,
        "Exile": 1101,
        "APR Performance": 1102,
        "Hotmatch": 1103,
        "BSA": 1105,
        "Derbi": 1106,
        "Locus": 1107,
        "Zender": 1108,
        "BRP": 1109,
        "Campagna": 1110,
        "Talbot-Lago": 1111,
        "Lanz": 1112,
        "Carbon Motors": 1114,
        "Faun": 1115,
        "Kramer": 1116,
        "Sbarro": 1117,
        "Matech": 1118,
        "Ridox": 1120,
        "Armet": 1121,
        "Beijing": 1122,
        "BMY": 1123,
        "GTK": 1124,
        "Thiokol": 1127,
        "International Harvester-Hough": 1128,
        "Pullman-Standard": 1129,
        "Sakai": 1130,
        "Irizar": 1131,
        "9ff": 1132,
        "Novitec Rosso": 1133,
        "Citroën-Kégresse": 1134,
        "Benelli": 1136,
        "Guy": 1137,
        "UTDC": 1138,
        "Massey-Harris": 1139,
        "UD": 1140,
        "Comil": 1141,
        "Güldner": 1142,
        "Velorex": 1143,
        "Tramontana": 1146,
        "Aircraft Armaments": 1148,
        "GKN Sankey": 1149,
        "Trion": 1150,
        "VPK": 1151,
        "Gibbs": 1152,
        "Devel": 1153,
        "Speed Up": 1154,
        "Equus": 1155,
        "Alumi Craft": 1156,
        "New South Wales Railway Company": 1157,
        "Sartorie Meccaniche": 1158,
        "Schneider": 1159,
        "HDT Global": 1160,
        "Troller": 1161,
        "Speedcar": 1162,
        "Brewster": 1164,
        "Gomselmash": 1165,
        "Prinoth": 1166,
        "TREKOL": 1168,
        "Agrale": 1169,
        "Sebring-Vanguard": 1171,
        "Stara": 1173,
        "Hasbro": 1175,
        "Racing Point": 1176,
        "Iseki": 1177,
        "Varis": 1179,
        "Vespa": 1181,
        "Arch": 1182,
        "XPeng": 1183,
        "BelAZ": 1184,
        "Schäffer": 1185,
        "Czinger": 1186,
        "SGP": 1187,
        "Cirrus": 1188,
        "Macchi": 1189,
        "BMZ": 1190,
        "Faurby": 1191,
        "Diamond Aircraft": 1192,
        "Canadian Car and Foundry": 1193,
        "Alstom/Bombardier": 1194,
        "WACO": 1195,
        "NHIndustries": 1196,
        "NEVZ": 1197,
        "Horten": 1198,
        "Morrison-Knudsen": 1199,
        "Kisha Seizo": 1200,
        "JF Cail & Cie": 1201,
        "Kawanishi": 1202,
        "Gulfstream": 1203,
        "Fiat-Abarth": 1204,
        "Mazagon Dock Shipbuilders": 1205,
        "Marinette Marine": 1206,
        "Blackburn": 1207,
        "Derby Works": 1209,
        "Consolidated Steel": 1210,
        "Seattle-Tacoma Shipbuilding": 1211,
        "Nanchang": 1212,
        "HMNB Portsmouth": 1213,
        "Team Associated": 1215,
        "J-TREC": 1216,
        "SECN": 1217,
        "Atlas": 1219,
        "GAC Toyota": 1220,
        "Norsjö": 1221,
        "MD Rallye": 1222,
        "Robur": 1223,
        "FTE": 1224,
        "Thames": 1225,
        "Zakspeed": 1226,
        "Aaron Hawley": 1227,
        "Joss": 1228,
        "Irmscher": 1229,
        "Argo": 1230,
        "Phantom": 1231,
        "Hayes": 1233,
        "Harlan": 1234,
        "Swift": 1235,
        "Kaiser-Frazer": 1236,
        "Rossion": 1237,
        "Bizzarrini": 1239,
        "Melex": 1240,
        "ings": 1241,
        "McMillin": 1242,
        "Terex": 1243,
        "Duratrax": 1244,
        "Brawn": 1245,
        "Isotta Fraschini": 1246,
        "Cizeta-Moroder": 1247,
        "Gilera": 1249,
        "Linde": 1250,
        "Sinotruk": 1251,
        "KdF": 1252,
        "Maxwell": 1253,
        "Sunbeam": 1254,
        "OKB-16": 1255,
        "Bryant": 1256,
        "Shacman": 1257,
        "FNSS": 1258,
        "Zeppelin": 1259,
        "Alpina": 1260,
        "Gehl": 1261,
        "Sandock-Austral": 1263,
        "Talbot": 1264,
        "Csepel": 1265,
        "Beijing-Hyundai": 1266,
        "Essex": 1267,
        "Armscor": 1268,
        "Karrier": 1269,
        "Bill Thomas": 1270,
        "Takraf": 1271,
        "Gräf-Steyr": 1273,
        "Schluter": 1274,
        "Kurogane": 1276,
        "North Korea State Factories": 1277,
        "Icona": 1278,
        "FAP": 1279,
        "HME": 1280,
        "Lightning": 1281,
        "Kymco": 1282,
        "Saipa": 1283,
        "Rheinmetall-Borsig": 1285,
        "RAESR": 1287,
        "Rosomak": 1288,
        "Sud Aviation": 1289,
        "DesignLine": 1290,
        "FTR Moto": 1291,
        "Daimler-Motoren-Gesellschaft": 1292,
        "Crossley": 1293,
        "RJ Anderson": 1294,
        "Dongfeng-Yueda Kia": 1295,
        "JMC-Ford": 1296,
        "BXR": 1297,
        "Roadster Shop": 1299,
        "Byton": 1300,
        "SHERP": 1301,
        "World of Outlaws": 1302,
        "Tatum": 1303,
        "Techrules": 1304,
        "Label Motorsports": 1305,
        "Avtoros": 1306,
        "Roush": 1307,
        "Changan-Suzuki": 1308,
        "Guangzhou-Honda": 1310,
        "Laksana": 1311,
        "Matra": 1312,
        "Automobili Amos": 1314,
        "Vyrus": 1315,
        "Zagato": 1317,
        "Faraday Future": 1318,
        "Transrapid": 1319,
        "IHI": 1320,
        "Changan-Ford": 1321,
        "AITO": 1322,
        "Haines Signature": 1323,
        "Boston Whaler": 1324,
        "Air Tractor": 1325,
        "West Point Foundry": 1326,
        "KB Rubin": 1327,
        "Newport Workshops": 1328,
        "JNR": 1329,
        "Royal Aircraft Factory": 1330,
        "Bréguet": 1331,
        "Kaman": 1332,
        "UKVZ": 1333,
        "Portsmouth Naval Shipyard": 1334,
        "SWS": 1335,
        "Paris-Lyon-Méditerranée": 1336,
        "Mooney": 1337,
        "LTV": 1338,
        "Ryan": 1339,
        "Yangwang": 1340,
        "Damen": 1341,
        "Chittaranjan Locomotive Works": 1342,
        "Zivko": 1343,
        "Juniata Shops": 1344,
        "Kawasaki-Nippon Sharyo": 1345,
        "Beriev": 1346,
        "Howaldtswerke-Deutsche Werft": 1347,
        "FV Frangivento": 1348,
        "Fieseler": 1349,
        "Amur Shipbuilding Plant": 1350,
        "AnsaldoBreda": 1352,
        "CMN": 1355,
        "Tecnam": 1356,
        "Cammell Laird": 1357,
        "Yokosuka": 1358,
        "Deutsche Werke": 1359,
        "AG Vulcan Stettin": 1361,
        "CAC": 1362,
        "AutoSelect": 1363,
        "Vagonmash": 1365,
        "KVBZ": 1366,
        "OGR di Verona Porta Vescovo": 1367,
        "Dynapac": 1368,
        "Trumpchi": 1370,
        "Ruffian": 1371,
        "BRM": 1372,
        "Hommell": 1373,
        "Light Car Company": 1374,
        "Grinnall": 1375,
        "Tempo": 1376,
        "Universal Carrier": 1377,
        "Merkur": 1378,
        "Blastolene": 1379,
        "Global": 1382,
        "Optima": 1383,
        "Lotec": 1384,
        "Traxxas": 1385,
        "PGO": 1386,
        "AGS": 1387,
        "Fondmetal": 1388,
        "Coloni": 1389,
        "Glas": 1390,
        "DIO": 1391,
        "Big Dog": 1392,
        "Bendix": 1393,
        "Scot": 1394,
        "Hanayashiki": 1395,
        "Terex-Demag": 1397,
        "VIS Racing": 1398,
        "UMZ": 1399,
        "Xiaolong": 1400,
        "DeJong": 1401,
        "Damon": 1402,
        "Dauer": 1403,
        "American": 1404,
        "Jiotto": 1405,
        "Choro Q Motors": 1406,
        "Fiat-Hitachi": 1407,
        "ERA": 1408,
        "Napier-Railton": 1409,
        "ETI-Škoda": 1415,
        "IC": 1416,
        "Latil": 1418,
        "Sherco": 1419,
        "RAVO": 1420,
        "Denel Land Systems": 1421,
        "Hoffmann": 1422,
        "BAZ": 1423,
        "Charlatte": 1424,
        "Stanley": 1425,
        "Darracq": 1426,
        "Amédée Bollée": 1427,
        "HRT": 1428,
        "FWD": 1429,
        "Cushman": 1430,
        "Foden": 1431,
        "ST Engineering": 1432,
        "Huta Stalowa Wola": 1433,
        "Marmon": 1434,
        "NPO Splav": 1435,
        "Gurgel": 1436,
        "Genty": 1437,
        "Tarpan": 1438,
        "LMS": 1439,
        "Hamann": 1440,
        "Olsbergs MSE": 1441,
        "Brawner-Hawk": 1442,
        "Ehrhardt": 1443,
        "Vickers-Crossley": 1444,
        "Joint Service Headquarters": 1445,
        "DARPA": 1446,
        "NMZ": 1447,
        "KBM": 1448,
        "STT": 1449,
        "Lucra": 1450,
        "A-RF": 1451,
        "USAOC": 1453,
        "Vivian Loyd and Co": 1454,
        "Swan Hunter": 1455,
        "Bernardini": 1456,
        "TULOMSAS": 1457,
        "Google": 1458,
        "Penhall": 1459,
        "Ammann-Yanmar": 1460,
        "Tech 3": 1461,
        "Thomas B. Jeffery Company": 1462,
        "bb-Mercedes": 1463,
        "Navistar": 1464,
        "Bogdan": 1465,
        "Laraki": 1466,
        "Zenos": 1468,
        "Oliver": 1469,
        "Mansory": 1470,
        "YuMZ": 1473,
        "Jefferies": 1475,
        "TAMSE": 1476,
        "Aebi": 1477,
        "Haima": 1478,
        "Shanghai-Škoda": 1479,
        "Dongfeng-Peugeot": 1480,
        "Riich": 1481,
        "AQOS": 1484,
        "Valtion Tykkitehdas": 1485,
        "Paton": 1487,
        "Overdrive": 1488,
        "Dewulf": 1489,
        "Nikola": 1490,
        "Drako": 1491,
        "Brubaker": 1492,
        "Aspark": 1493,
        "Blitzworld": 1494,
        "Brenthel Industries": 1495,
        "Hercules": 1497,
        "Max Steel": 1498,
        "TANK": 1499,
        "Forsberg Racing": 1500,
        "Tushek": 1501,
        "ARES": 1502,
        "Five Star": 1503,
        "Uniflite": 1504,
        "Air Creation": 1505,
        "Hyundai Heavy Industries": 1506,
        "Waggonfabrik Uerdingen": 1507,
        "Riva": 1508,
        "Baltimore and Ohio Railroad": 1509,
        "Pfalz": 1510,
        "Avonside Engine Company": 1511,
        "HCP": 1512,
        "Vossloh": 1513,
        "Bollinger Shipyards": 1514,
        "Britten-Norman": 1515,
        "Electroputere": 1516,
        "Denney": 1517,
        "Xi'an": 1518,
        "T'Trans": 1519,
        "BSC Marine Group": 1520,
        "Arcfox": 1522,
        "Maule": 1523,
        "Sudomekh Shipyard": 1524,
        "Hong Kong Tramways": 1525,
        "New Orleans Regional Transit Authority": 1526,
        "J. G. Brill Company": 1527,
        "Siemens-Duewag": 1528,
        "Odense Steel Shipyard": 1529,
        "Aircraft Carrier Alliance": 1530,
        "Kimera": 1531,
        "Caproni": 1532,
        "Zavod No. 42": 1533,
        "Duewag": 1534,
        "Nord": 1536,
        "Austal USA": 1537,
        "Stiga": 1538,
        "Toro": 1539,
        "AG Weser": 1540,
        "Myasishchev": 1541,
        "McMurtry": 1542,
        "Philadelphia Naval Shipyard": 1543,
        "HMNB Devonport": 1544,
        "J. Samuel White": 1545,
        "Huntington Ingalls Industries": 1546,
        "Tonka": 1547,
        "Paccar": 1548,
        "Bartini": 1550,
        "Pafawag": 1551,
        "Hitachi-Mitsubishi-Toshiba": 1552,
        "Pro-Line": 1553,
        "Kocherigin": 1554,
        "Tikhoretsk Machine Building Plant": 1556,
        "Alna Koki": 1557,
        "Tachikawa": 1558,
        "Radford": 1559,
        "Aion": 1561,
        "Ganz": 1562,
        "Maruti Suzuki": 1563,
        "Triple E": 1564,
        "Bass Cat": 1565,
        "Fenomenon": 1566,
        "Sava": 1567,
        "Mega": 1569,
        "Wuhan Lingyun": 1570,
        "TMC": 1571,
        "Askam DeSoto": 1572,
        "Riley and Scott": 1573,
        "Matra-Simca": 1574,
        "Facel Véga": 1577,
        "FMR": 1578,
        "Kayman": 1579,
        "Simtek": 1580,
        "Farboud": 1581,
        "Vemac": 1582,
        "STRANA": 1583,
        "Art Morrison": 1584,
        "Spähpanzer": 1585,
        "Leyton House": 1586,
        "Flyer": 1587,
        "Italjet": 1589,
        "Bernard": 1590,
        "Jedi": 1591,
        "LeTourneau-Westinghouse": 1592,
        "Stout": 1593,
        "Commonwealth Government Ordnance Factory": 1594,
        "Lingenfelter": 1595,
        "Thrust": 1596,
        "AIL": 1597,
        "Bucyrus": 1598,
        "MTT": 1599,
        "Crown": 1602,
        "Automecanica Moreni": 1603,
        "B Engineering": 1604,
        "McRae": 1606,
        "Elgin": 1607,
        "RZDM": 1608,
        "Thomson-CSF": 1609,
        "Aktiv-Fischer": 1611,
        "Sinclair": 1612,
        "Porter": 1613,
        "Delage": 1614,
        "Iveco-Magirus": 1615,
        "Gregoire": 1616,
        "Lea-Francis": 1617,
        "Cugnot": 1618,
        "Northwest": 1620,
        "UCBC": 1621,
        "Excalibur": 1622,
        "Classic Design Concepts": 1623,
        "LaSalle": 1624,
        "Avions Voisin": 1625,
        "TMZ": 1627,
        "Bova": 1628,
        "Coyote": 1629,
        "Palatov": 1630,
        "Midas": 1632,
        "Hispano-Suiza": 1633,
        "Excelsior": 1634,
        "Rage": 1635,
        "Frazer-Nash": 1636,
        "LKW": 1637,
        "Skip Barber": 1638,
        "Foster-Miller": 1639,
        "Waterloo Manufacturing Company": 1641,
        "Locatelli": 1642,
        "Fahr": 1643,
        "Tajima": 1644,
        "Grand Blank Arsenal": 1645,
        "Sinter": 1647,
        "Sŭngni Automobile Factory": 1650,
        "Marconi": 1651,
        "Kato Works": 1652,
        "Hatz": 1654,
        "Smith": 1655,
        "Proterra": 1656,
        "Robby Gordon": 1657,
        "Felino": 1658,
        "Paramount": 1659,
        "Yellow Coach": 1660,
        "Buggyra": 1662,
        "Bricklin": 1663,
        "Rebellion": 1664,
        "Bloodhound": 1665,
        "Zahnradfabrik": 1666,
        "Klöckner-Humboldt-Deutz": 1667,
        "Moses Smith Racing": 1668,
        "Osaka": 1669,
        "Ikarus-Zemun": 1670,
        "Rikuo": 1671,
        "British Aircraft Corporation": 1672,
        "Hako": 1673,
        "Burgh Island": 1674,
        "Shadow": 1675,
        "MZ": 1676,
        "BBC": 1677,
        "Conquest": 1678,
        "Bering": 1679,
        "ART Racing": 1680,
        "Inferno Automobili": 1681,
        "RMC": 1682,
        "Premier": 1683,
        "Fiatagri": 1684,
        "LEVC": 1685,
        "MCR Race Cars": 1686,
        "Lusse": 1687,
        "Henderson": 1688,
        "Krupp-Daimler": 1689,
        "JAC": 1691,
        "Nanjing-Iveco": 1692,
        "Vickers-FMC": 1693,
        "Beck Kustoms": 1694,
        "Karsan": 1695,
        "Troy-Bilt": 1696,
        "TAMO": 1697,
        "Enfield": 1698,
        "Fowler": 1699,
        "Kaisar": 1700,
        "SIN": 1701,
        "Morrison-Electricar": 1702,
        "Automobil Ersatzdepot": 1703,
        "Austro-Daimler": 1704,
        "Scarab": 1705,
        "HS Customs": 1707,
        "Plasan": 1708,
        "INKAS": 1710,
        "Steyr-Krupp": 1711,
        "Berkhof": 1712,
        "STC Delta": 1713,
        "Melkus": 1714,
        "Lucid": 1715,
        "Zero to 60 Designs": 1717,
        "Lifan": 1718,
        "Galpin": 1719,
        "HARDI": 1720,
        "Wegmann": 1721,
        "IMT": 1723,
        "Foton": 1726,
        "Sung's Garage": 1728,
        "Bourget's Bike Works": 1729,
        "Junak": 1730,
        "Shelby Cooper": 1731,
        "Siloking": 1732,
        "SPA-Viberti": 1734,
        "Walt Siegl": 1735,
        "Chavdar": 1736,
        "Fortschritt": 1737,
        "Dormashina": 1738,
        "Mann": 1739,
        "Konecranes": 1740,
        "North British Locomotive Company": 1742,
        "Emory Motorsports": 1743,
        "WEY": 1744,
        "GAC": 1745,
        "KIM": 1748,
        "Nesselsdorfer": 1749,
        "Webster Motor Company": 1751,
        "Garret's Rod Shop": 1752,
        "ARO": 1753,
        "Yutong": 1754,
        "MTX": 1755,
        "NTS": 1756,
        "Torino Design": 1758,
        "AWZ": 1759,
        "Apex": 1760,
        "Century": 1761,
        "Bamby": 1762,
        "Armada Engineering": 1763,
        "Singer-Williams": 1764,
        "Sierra": 1765,
        "Tentrem": 1766,
        "Avro Canada": 1767,
        "Vision Automobiles Paris": 1768,
        "Ajlani": 1769,
        "Brütsch": 1770,
        "Faresin": 1771,
        "Naran": 1772,
        "Ikenga": 1773,
        "Baojun": 1774,
        "Interstyl": 1775,
        "Corbitt": 1778,
        "Fountain": 1780,
        "Maffei": 1781,
        "Orenstein & Koppel": 1783,
        "ICON Aircraft": 1784,
        "Coeur": 1785,
        "Sea Ray": 1786,
        "CubCrafters": 1788,
        "Daher": 1789,
        "Blériot": 1791,
        "Pesa": 1792,
        "Zhuzhou Electric Locomotive Works": 1793,
        "PH Sport": 1794,
        "Stratford Works": 1795,
        "Seversky": 1796,
        "Aermacchi": 1797,
        "Savoia-Marchetti": 1798,
        "Van's Aircraft": 1799,
        "Francorail": 1800,
        "Gladding-Hearn Shipbuilding": 1801,
        "DWM": 1802,
        "CRRC": 1803,
        "CNR": 1804,
        "Carris": 1805,
        "Sormovo": 1806,
        "Hitachi Rail Italy": 1807,
        "Dassault-Dornier": 1808,
        "Let": 1809,
        "Hero": 1810,
        "Curtiss": 1811,
        "Lanser BV": 1812,
        "Kvaerner Masa-Yards": 1813,
        "Stadler": 1814,
        "Canadair": 1815,
        "ANF": 1816,
        "Walkers Limited": 1817,
        "Heisler Locomotive Works": 1818,
        "Cooke Locomotive Works": 1819,
        "Melbourne & Metropolitan Tramways Board": 1821,
        "Société Franco-Belge": 1822,
        "SACM": 1823,
        "Beyer, Peacock & Company": 1824,
        "Șantierul Naval 2 Mai": 1825,
        "Maxus": 1826,
        "Brilliance": 1827,
        "Schweizer": 1828,
        "Cincinnati Car Company": 1829,
        "Agrifac": 1830,
        "MotivePower": 1831,
        "Horwich Works": 1832,
        "Lokomotivfabrik Floridsdorf": 1834,
        "Changan-DS": 1835,
        "Scag": 1837,
        "Greening Auto Company": 1838,
        "Krylov State Research Center": 1839,
        "Fairfield Shipbuilding and Engineering": 1841,
        "Spartan": 1842,
        "Ateliers et Chantiers de la Loire": 1843,
        "Kriegsmarinewerft Wilhelmshaven": 1844,
        "Wilton-Fijenoord": 1845,
        "Talgo": 1846,
        "SNCASE": 1848,
        "Bloch": 1849,
        "St Rollox Works": 1850,
        "Seibu Tokorozawa Vehicle Factory": 1852,
        "Rohr": 1853,
        "Kronshtadt": 1856,
        "Princess": 1857,
        "Tyszkiewicza": 1859,
        "BBTBrPanc": 1860,
        "Vanwall": 1862,
        "Brunon-Valette": 1863,
        "Associated Engineers Inc.": 1864,
        "EMC": 1866,
        "Götaverken": 1867,
        "Rotterdamsche Droogdok Maatschappij": 1868,
        "Reform": 1869,
        "FS Trenitalia": 1871,
        "Reggiane": 1872,
        "Stampe-Vertongen": 1873,
        "ASEA": 1874,
        "ATR": 1875,
        "Ebusco": 1876,
        "HiPhi": 1877,
        "Naniwa Koki": 1880,
        "ORA": 1882,
        "EarthRoamer": 1884,
        "Konstal": 1885,
        "Bryansk Machine-Building Plant": 1889,
        "Air Commander": 1891,
        "Fablok": 1892,
        "Spectre": 1894,
        "Dragon": 1896,
        "WR": 1897,
        "Ward LaFrance": 1898,
        "Delfino": 1899,
        "Trident": 1900,
        "Nike": 1901,
        "SAE International": 1902,
        "Toyopet": 1903,
        "Super Aguri": 1904,
        "Midland": 1905,
        "Fouquet": 1906,
        "Ruska": 1907,
        "KSK": 1908,
        "Guldstrand": 1909,
        "Hustler": 1910,
        "Corsair": 1911,
        "Michigan": 1912,
        "Minotor-Service": 1913,
        "Dresser": 1914,
        "Border": 1915,
        "Airstream": 1916,
        "Aerogear": 1917,
        "Wings West": 1918,
        "Do-Luck": 1919,
        "Sparco": 1920,
        "M2": 1922,
        "Henry J": 1923,
        "Dallenbach": 1925,
        "HTT": 1926,
        "Coachmen": 1927,
        "Sukida": 1928,
        "Confederate": 1929,
        "Zhongxing": 1930,
        "Fioravanti": 1931,
        "Vision": 1932,
        "IKA-Renault": 1933,
        "Modenas": 1934,
        "Sunred": 1935,
        "ČZ": 1936,
        "High End Performance": 1937,
        "Yellow Cab": 1938,
        "Marion Power Shovel": 1939,
        "Matford": 1941,
        "Pemfab": 1942,
        "Minibus": 1943,
        "Casalini": 1944,
        "MOL": 1945,
        "Minerva": 1946,
        "FIRMACO": 1947,
        "AEM Racing": 1948,
        "Clément-Bayard": 1949,
        "Stearns": 1950,
        "Singer": 1951,
        "Locomobile": 1952,
        "Grand Touring Garage": 1953,
        "Phoenix Aerospace": 1954,
        "LMC": 1955,
        "Bosmal": 1956,
        "Thyssen": 1957,
        "Kadron": 1960,
        "VMTZ": 1961,
        "Rupp": 1964,
        "Bryanskiy Arsenal": 1965,
        "HIT": 1966,
        "Trevis-Offenhauser": 1968,
        "Supacat": 1969,
        "Heil": 1970,
        "Carver": 1971,
        "Terberg": 1972,
        "Ilmor": 1973,
        "Team Roberts": 1974,
        "Aquila": 1976,
        "Osella": 1977,
        "Muromteplovoz": 1978,
        "Weserhütte": 1979,
        "SLD-Lorraine": 1980,
        "Newell": 1981,
        "Argyll": 1982,
        "Thwaites": 1983,
        "Charron": 1985,
        "Plaxton": 1987,
        "Jones": 1989,
        "NPO Mashinostroyeniya": 1990,
        "Suncrest": 1992,
        "Atkinson": 1993,
        "Carlsson": 1994,
        "Taylor": 1996,
        "Goupil": 1997,
        "Entwistle": 1998,
        "Avibras": 1999,
        "Kuhn": 2000,
        "Dammann": 2001,
        "Osca": 2002,
        "Unic": 2003,
        "Husaberg": 2004,
        "Standard": 2005,
        "Ralt": 2006,
        "Élan": 2007,
        "Yurginsky Mashzavod": 2008,
        "DEG": 2009,
        "Fittipaldi": 2010,
        "Ansaldo-SPA": 2011,
        "Cockpit Tatebayashi": 2012,
        "Bomex": 2013,
        "ZENN": 2014,
        "Gleagle": 2015,
        "Firestone": 2016,
        "Hahn": 2017,
        "Evil Empire": 2018,
        "Collision Solutions": 2019,
        "Zytek": 2020,
        "ONUK": 2022,
        "Koziolek Design": 2024,
        "Dingo": 2025,
        "Royal Enfield": 2027,
        "Ariens": 2028,
        "Alpine Armoring": 2029,
        "Carmichael": 2030,
        "Reaction Dynamics": 2032,
        "Motobécane": 2033,
        "Northwestern": 2034,
        "John Deere-Lanz": 2036,
        "PAL-V": 2037,
        "Dobbertin": 2038,
        "Kepler": 2039,
        "Goventosa-Cislaghi": 2040,
        "NNSTU": 2041,
        "Allied Machinery Manufacturing Company": 2042,
        "Enjuku Racing": 2043,
        "Ikarus-EAG": 2044,
        "nanoFlowcell": 2045,
        "Perlini": 2046,
        "Horsch": 2047,
        "Robinson and Kershaw": 2049,
        "Shuanghuan": 2050,
        "Speed Demon": 2051,
        "Atelierele Leonida": 2052,
        "Brockway": 2054,
        "Falcon": 2055,
        "204. Panzerregiment": 2056,
        "Twin Coach": 2057,
        "FMZ": 2058,
        "Horex": 2059,
        "Predator": 2060,
        "Jinbei": 2061,
        "Sunwin": 2062,
        "Shifeng": 2063,
        "Arrowpointe": 2064,
        "Tractorri": 2065,
        "Victory": 2066,
        "Goldhofer": 2067,
        "AMW": 2068,
        "Aussie Racing Cars": 2069,
        "Executive": 2070,
        "King Long": 2071,
        "Shudu": 2072,
        "TechArt": 2073,
        "Hess": 2074,
        "Mitsui Engineering & Shipbuilding": 2075,
        "DAT": 2076,
        "Wirtgen": 2077,
        "Golden Dragon": 2078,
        "Saurer-Werk": 2080,
        "NefAZ": 2082,
        "Adler": 2083,
        "Detroit Electric": 2085,
        "AUSA": 2088,
        "Bitelli": 2089,
        "ASC": 2090,
        "Agromash": 2091,
        "Redlands": 2092,
        "CFMoto": 2094,
        "Tecnobus": 2095,
        "StreetScooter": 2096,
        "Vanda Electrics": 2097,
        "USAC": 2098,
        "Menck": 2099,
        "Eckert's Rod & Custom": 2100,
        "Vencer": 2101,
        "Shanghai": 2102,
        "Chris Holstrom Concepts": 2103,
        "Buckshot Racing": 2104,
        "Dutton": 2105,
        "Norma": 2106,
        "Exotic Rides": 2107,
        "VLF": 2108,
        "Manor Racing": 2109,
        "Harbilt": 2110,
        "Volzhanin": 2112,
        "Quintin Brothers Auto & Performance": 2113,
        "Shanghai-Chevrolet": 2114,
        "Dongfeng-Nissan": 2116,
        "Shanghai-Cadillac": 2117,
        "Jannarelly": 2118,
        "ArmaTrac": 2119,
        "Strautmann": 2120,
        "Funco Motorsports": 2122,
        "UTB": 2123,
        "Wicked Fabrication": 2124,
        "FFB Tabbert": 2125,
        "Johnston": 2127,
        "LEZ": 2128,
        "Trinity-Equitable Shipyards": 2129,
        "National RV": 2130,
        "Gleaner": 2131,
        "Feline": 2132,
        "Bolinder-Munktell": 2133,
        "Karlmann": 2134,
        "Magna Steyr": 2135,
        "Fujita Engineering": 2136,
        "J's Racing": 2137,
        "Knaus": 2138,
        "Shibaura": 2140,
        "Armored Vehicle Development Center": 2141,
        "Hansa-Lloyd": 2142,
        "KEZ": 2143,
        "ÖBB-Postbus": 2144,
        "ABOAG": 2145,
        "Đuro Đaković": 2146,
        "Alan Mann": 2147,
        "Lazareth": 2148,
        "Balkancar": 2149,
        "Minneapolis-Moline": 2150,
        "Gunther Werks": 2152,
        "Chausson": 2153,
        "Auto Produce Boss": 2154,
        "Sigma": 2155,
        "Bulgaralpine": 2159,
        "Bronto": 2160,
        "Dutchboys Hotrods": 2161,
        "Rides By Kam": 2162,
        "ELVO": 2163,
        "Vaydor": 2164,
        "J&J Amusements": 2165,
        "Vezdekhody Pavlova": 2166,
        "Vermeer": 2168,
        "Blown Outlaws": 2170,
        "A:Level": 2171,
        "Mondial": 2173,
        "R-Magic": 2175,
        "Lake Shore": 2176,
        "Toleman": 2177,
        "Beltoise": 2178,
        "Buddy L": 2179,
        "Rottne": 2180,
        "Barbie": 2182,
        "Prodrive": 2184,
        "Hairy Glass": 2185,
        "Magnus Jinstrand": 2187,
        "Duke Dynamics": 2188,
        "Marinette/Kvichak": 2189,
        "Perl": 2190,
        "SNCB": 2192,
        "Prout": 2193,
        "Falkenried": 2194,
        "Cantiere Navale de Poli": 2195,
        "Aero-Works": 2196,
        "Kitson & Company": 2197,
        "U-Boat Worx": 2198,
        "Lungteh": 2199,
        "HAL": 2200,
        "Main Iron Works": 2201,
        "Perry": 2202,
        "Fairbanks-Morse": 2203,
        "Zlin Aviation": 2204,
        "Robin Aircraft": 2205,
        "AutoGyro": 2206,
        "Heli-Sport": 2207,
        "Revolution": 2208,
        "Brissonneau and Lotz": 2209,
        "SWP/FFA/BBC/SAAS": 2211,
        "Electric Rapid Transit Company": 2212,
        "SWS/SIG": 2213,
        "Bodewes": 2215,
        "Sulzer": 2216,
        "British Yukon Navigation Co.": 2217,
        "Burnham, Williams & Co.": 2218,
        "T.D. Wilcox": 2219,
        "Fairchild": 2220,
        "Vancouver Shipyards": 2221,
        "Eastleigh Works": 2222,
        "Railpower": 2223,
        "NSM": 2224,
        "Ditchburn and Mare": 2225,
        "Motala Verkstad": 2226,
        "Saunders-Roe": 2227,
        "Bodan-Werft": 2228,
        "Österreichische Schiffswerften": 2229,
        "UGL Rail": 2230,
        "Wellcraft": 2231,
        "SeaArk": 2232,
        "Messerschmitt-Bölkow-Blohm": 2233,
        "Reichsmarinewerft Wilhelmshaven": 2234,
        "SIAI-Marchetti": 2236,
        "Bede": 2237,
        "Trident Pontoons": 2238,
        "Jeanneau": 2239,
        "PKTS": 2240,
        "Ural Locomotives": 2241,
        "William Doxford & Sons": 2242,
        "Fujinagata Shipyards": 2243,
        "Socata": 2244,
        "Aleksandrovsky Mechanical Plant": 2245,
        "J. Boel & Zonen": 2248,
        "GEC Alsthom-Siemens": 2249,
        "Sodicars": 2250,
        "DMZ": 2251,
        "VT Halter Marine": 2253,
        "Pfanzelt": 2254,
        "ERO": 2255,
        "Vervaet": 2256,
        "Meyer Werft": 2257,
        "Climax Manufacturing Company": 2258,
        "ICE Marine": 2259,
        "Crosslé": 2260,
        "XtremeAir": 2261,
        "Hawkes Ocean Technologies": 2263,
        "Harmon Rocket": 2264,
        "Slick Aircraft": 2265,
        "Westinghouse": 2266,
        "SeaRey": 2267,
        "Spencer": 2268,
        "Martin Marietta": 2269,
        "PLM": 2270,
        "Maschinenfabrik Esslingen": 2271,
        "Oxboard": 2272,
        "Vostochnaya Verf": 2273,
        "Gomaco": 2274,
        "Breaux Brothers": 2275,
        "EDi Rail": 2276,
        "PZL Mielec": 2277,
        "Ateliers et Chantiers de Penhoët": 2278,
        "SEPECAT": 2279,
        "Hatteras": 2280,
        "Severnoye Design Bureau": 2282,
        "Navantia": 2283,
        "Alumicraft": 2284,
        "Sanger": 2286,
        "Windhoff": 2287,
        "Benetti": 2288,
        "Baglietto": 2290,
        "Lionel": 2291,
        "Lebedenko": 2293,
        "DEUS": 2294,
        "Jetta": 2296,
        "Segway": 2298,
        "Zelenodolsk Shipyard": 2300,
        "Peene-Werft": 2301,
        "DSME": 2302,
        "British Hovercraft Corporation": 2304,
        "Chatham Dockyard": 2305,
        "Continental": 2306,
        "Changan-Lincoln": 2307,
        "Samlesbury Engineering": 2311,
        "Meiningen Steam Locomotive Works": 2313,
        "HVF": 2315,
        "TSR": 2316,
        "WAU": 2317,
        "Bremer Vulkan": 2318,
        "Dalian Shipbuilding": 2319,
        "Hohenzollern Locomotive Works": 2320,
        "Dockstavarvet": 2321,
        "More": 2322,
        "Shahid Kolah Dooz Industrial Complex": 2324,
        "DAP": 2325,
        "INKA": 2326,
        "W.G. Bagnall": 2328,
        "Airspeed": 2329,
        "Halberstadt": 2330,
        "Morane-Saulnier": 2332,
        "SMZ": 2333,
        "Bolloré": 2334,
        "Bombardier-Siemens-DWA": 2335,
        "Naikai Shipbuilding": 2336,
        "William Denny": 2337,
        "Hawthorn Leslie": 2338,
        "Kaiserliche Werft Wilhelmshaven": 2339,
        "Dravo Corporation": 2340,
        "Sun Shipbuilding & Drydock Co.": 2341,
        "Von Roll": 2342,
        "Zvenigovsky Shipbuilding Plant": 2343,
        "Limendsky Shipbuilding-Repair Plant": 2344,
        "Onohama Shipyards": 2346,
        "KAI": 2347,
        "United States Navy": 2348,
        "Orlando Brothers Shipyard": 2351,
        "CANT": 2352,
        "Vossloh Kiepe": 2353,
        "Lake": 2354,
        "Lokomo": 2355,
        "Transall": 2356,
        "Arsenal de Lorient": 2359,
        "Elemental": 2360,
        "HPI Racing": 2362,
        "Caster Racing": 2363,
        "SMI-Motorsport": 2364,
        "McAllister Racing": 2365,
        "Xceed RC": 2366,
        "ČSD": 2367,
        "Davenport Locomotive Works": 2368,
        "Chengdu-PAC": 2369,
        "Heuliez": 2370,
        "Gmeinder": 2372,
        "NIIFP": 2373,
        "Niigata Transys": 2375,
        "TEVZ": 2376,
        "Hyperion": 2377,
        "GABTU": 2379,
        "GCK": 2380,
        "ARF": 2381,
        "Konštrukta Trenčín": 2382,
        "Kravtsev": 2383,
        "Airship Industries": 2384,
        "Gremyakin": 2385,
        "IMAM": 2387,
        "VEB Lokomotivbau Karl Marx Babelsberg": 2388,
        "Šálek": 2389,
        "Agrio": 2390,
        "Ateliers et Chantiers de France": 2391,
        "Austin & Pickersgill": 2393,
        "Hacker-Craft": 2394,
        "Denver & Rio Grande Western": 2396,
        "Arkhangelsky": 2397,
        "Hughes's Locomotive & Tramway Engine Wor": 2399,
        "KMDB": 2401,
        "MANTAK": 2402,
        "Ciferal": 2403,
        "SAIC-Chevrolet": 2404,
        "Elbit Systems": 2408,
        "Perley A. Thomas Car Company": 2409,
        "Vicinity": 2410,
        "Aerospool": 2411,
        "XCMG": 2412,
        "Kawasaki-Tokyu": 2414,
        "Arsenal de l'Aéronautique": 2416,
        "SAIC-Audi": 2417,
        "Soueast": 2418,
        "SGM-Buick": 2419,
        "Oshan": 2420,
        "Rising Auto": 2423,
        "Geely Galaxy": 2424,
        "Metal Shark": 2427,
        "Baldwin-Westinghouse": 2429,
        "Artisan": 2431,
        "San Francisco Municipal Railway": 2432,
        "Kaluga Machine Factory": 2433,
        "SOKO": 2434,
        "Loire": 2435,
        "23 August Works": 2439,
        "Bristol Boats": 2442,
        "Bush Ranger": 2443,
        "GMD": 2444,
        "Atlet": 2445,
        "Dakar": 2446,
        "Nanjing": 2447,
        "Simmonites": 2448,
        "Lee": 2449,
        "Debora": 2450,
        "Kaengsaeng": 2452,
        "Isdera": 2453,
        "Elfin": 2454,
        "ACF": 2455,
        "Quaife": 2456,
        "Sintura": 2457,
        "Mari": 2459,
        "Spirit of America": 2461,
        "Coventry Climax": 2462,
        "LGOC": 2463,
        "DAC": 2464,
        "Andrea Moda": 2465,
        "Creation": 2467,
        "EuroBrun": 2468,
        "IAD": 2469,
        "CCM": 2470,
        "Tennant": 2471,
        "Krupp-Grusonwerk AG": 2472,
        "Sutphen": 2473,
        "Martin Motorsports": 2474,
        "HOA": 2476,
        "Modena": 2477,
        "Dmitrov Excavator Plant": 2478,
        "Head Turner Customs": 2479,
        "Exess": 2480,
        "Hong Nor": 2481,
        "Fuji": 2482,
        "Ecosse": 2483,
        "Quantum": 2484,
        "Albaret": 2485,
        "McGill Racing Team": 2486,
        "Bonner": 2488,
        "BR Racing": 2489,
        "Melling": 2490,
        "FUT Suchedniów": 2494,
        "Warynski": 2495,
        "Rally Raid UK": 2496,
        "Morooka": 2498,
        "FAM": 2500,
        "PITPRO": 2501,
        "N2A Motors": 2502,
        "Motorcity Europe": 2504,
        "Büssing": 2505,
        "Beta": 2507,
        "ElDorado National": 2508,
        "Pyongyang": 2509,
        "Métallurgique": 2510,
        "Peerless": 2511,
        "Woods Mobilette": 2512,
        "Delaunay-Belleville": 2513,
        "Calthorpe": 2514,
        "Tamplin": 2515,
        "Erskine": 2516,
        "Lagonda": 2517,
        "Kissel": 2518,
        "GN": 2519,
        "Virgin": 2520,
        "Crawford": 2521,
        "Menck and Hambrock": 2523,
        "Dexheimer": 2525,
        "Ikarbus": 2526,
        "Noge": 2527,
        "Twins Turbo Motorsports": 2529,
        "Mickey Thompson": 2530,
        "Cisitalia": 2531,
        "Davis": 2532,
        "LeTourneau": 2533,
        "Champion": 2534,
        "Irannational": 2535,
        "Anadol": 2536,
        "Kodiak America": 2537,
        "M-Speed": 2538,
        "SunLine Racing": 2539,
        "Sequential": 2540,
        "BredaMenarinibus": 2541,
        "West": 2543,
        "ACMA": 2545,
        "Project Mu": 2546,
        "Rotax": 2547,
        "Berkeley": 2548,
        "Nasamax": 2549,
        "Kudzu": 2550,
        "EAM": 2552,
        "Microcar": 2553,
        "Kobelco": 2554,
        "Takeuchi": 2555,
        "Keeway": 2557,
        "Simca-Gordini": 2558,
        "Suminoe": 2559,
        "Garage Saurus": 2561,
        "Solution F": 2563,
        "Shorland": 2564,
        "Henschel-Krupp": 2567,
        "Soltam": 2568,
        "Bautz": 2569,
        "NTChASV": 2570,
        "Autosan": 2571,
        "Magirus": 2572,
        "Tonar": 2573,
        "Allianz": 2574,
        "Fortin": 2576,
        "Kreger Fabrication": 2577,
        "Land Mobility Technologies": 2579,
        "Falgas": 2580,
        "Cabana": 2582,
        "Murray": 2583,
        "Kurtis Kraft-Offenhauser": 2584,
        "Epperly-Offenhauser": 2585,
        "Wetteroth-Offenhauser": 2586,
        "Adams-Sparks": 2587,
        "H.C.S.": 2588,
        "Encava": 2589,
        "Stevens-Miller": 2590,
        "Bultaco": 2591,
        "Rahal-Hogan": 2592,
        "Galmer": 2593,
        "Lloyd": 2594,
        "GC-Automobile": 2595,
        "Neoman": 2597,
        "UralZIS": 2598,
        "Little Wing Autogyros": 2599,
        "H.R.G.": 2601,
        "ZNEN": 2602,
        "Icon": 2603,
        "Bucciali": 2604,
        "Rootes Group": 2605,
        "Rod Bods Downunder": 2606,
        "Perentti": 2607,
        "Iconic": 2608,
        "HEAT Armor": 2609,
        "Broderson": 2610,
        "Pozzi MotorSports": 2611,
        "AmTran": 2612,
        "Wanshan Special Vehicle": 2613,
        "SIKA": 2614,
        "GM Korea": 2615,
        "Weidemann": 2616,
        "DeltaWing": 2618,
        "Brückenleger": 2619,
        "Ishikawajima": 2621,
        "Sankyo": 2622,
        "VOR": 2624,
        "Concrete Limited": 2625,
        "Otosan": 2626,
        "Genuine": 2629,
        "VTÚPV": 2632,
        "Baiyun": 2633,
        "PSA": 2639,
        "JRA Limited": 2641,
        "CAESAR": 2643,
        "Asia": 2645,
        "Atlas Copco": 2646,
        "Elite": 2647,
        "Thairung": 2648,
        "Lambda Performance": 2649,
        "G-Force": 2650,
        "DiDia": 2651,
        "IES": 2652,
        "JIC Magic": 2653,
        "OZTK": 2654,
        "Galion": 2656,
        "Dalmuir": 2657,
        "BMSTU": 2659,
        "Fabcar": 2660,
        "Autocarro": 2661,
        "Canadian Army": 2662,
        "Champ": 2663,
        "Shimmy": 2664,
        "Exagon": 2669,
        "Aptera": 2670,
        "Terraplane": 2671,
        "Land Systems OMC": 2672,
        "Loncin": 2673,
        "Rheem Manufacturing": 2674,
        "Spectre Performance": 2675,
        "Think Global": 2676,
        "Dunham Coach": 2677,
        "Oullim": 2679,
        "Eicher": 2681,
        "Jamara": 2683,
        "Sinoboom": 2684,
        "TCM": 2685,
        "GM Canada": 2686,
        "Catosa": 2687,
        "Bulletproof Automotive": 2688,
        "Peraves": 2691,
        "Hoist": 2692,
        "Terrafugia": 2693,
        "General American Aerocoach": 2694,
        "ED Design": 2695,
        "Hiriko": 2697,
        "Lehaitre": 2698,
        "Sanford": 2699,
        "LBTZ": 2700,
        "Lancashire": 2701,
        "Buffalo Springfield": 2702,
        "Chevrolet-Darley": 2703,
        "PBM": 2704,
        "JiR": 2705,
        "Forward Racing": 2706,
        "Devolro": 2707,
        "Amphicar": 2709,
        "Derby": 2710,
        "Gordon": 2711,
        "De Leotard": 2712,
        "Sunhill": 2714,
        "Bourgoin": 2716,
        "Skopak": 2717,
        "Dessoude": 2718,
        "Max Burrows Racing": 2719,
        "Perana": 2721,
        "Thornycroft": 2722,
        "Commuter Cars": 2723,
        "Diesel Jidosha": 2724,
        "Mait": 2725,
        "Cityline": 2726,
        "Cooper-Ford": 2727,
        "DAB": 2728,
        "Pilbeam": 2729,
        "Sodikart": 2730,
        "Formula K": 2731,
        "Otokar-Magirus Deutz": 2732,
        "CRG": 2733,
        "OK1": 2734,
        "DPE Kart Technology": 2735,
        "Scania-Kutter": 2736,
        "Jimmy's Customs": 2739,
        "SeAZ": 2741,
        "Cectek": 2742,
        "MMVZ": 2743,
        "Manitowoc": 2745,
        "WaterCar": 2747,
        "Fiat-Terni": 2748,
        "Tiffin": 2749,
        "Cub Cadet": 2751,
        "Wallack": 2752,
        "Plaisance": 2753,
        "RMZ": 2754,
        "Pleasure-Way": 2755,
        "Ellaspede": 2756,
        "Arrow": 2758,
        "Hankuk Fiber": 2759,
        "Jelcz-Berliet": 2760,
        "Greyhound": 2761,
        "FX Bikes Mountain Moto": 2763,
        "Graham": 2764,
        "Weber": 2765,
        "Columbia": 2766,
        "Thomas": 2767,
        "Mercer": 2768,
        "American Bantam": 2769,
        "Hart-Parr": 2771,
        "Skybury": 2772,
        "Youngman-Lotus": 2773,
        "Zettelmeyer": 2775,
        "Batallón de Arsenales 601": 2776,
        "Koford": 2777,
        "Gruau": 2778,
        "Boscoscuro": 2779,
        "Whelen": 2782,
        "SK": 2783,
        "C&R Racing": 2784,
        "UMP": 2786,
        "Tarf": 2787,
        "ETF": 2788,
        "Velántur": 2789,
        "Aspid": 2790,
        "Thales": 2791,
        "VPMZ": 2792,
        "Acciona": 2793,
        "Zotye": 2794,
        "Egger-Lohner": 2795,
        "Kahn": 2796,
        "Force Protection Europe": 2798,
        "Takeoka": 2799,
        "Zolland Design": 2800,
        "Lightyear": 2801,
        "Clean Motion": 2802,
        "Terrion": 2803,
        "Zarooq Motors": 2804,
        "Panhard & Levassor": 2805,
        "BC Customs": 2806,
        "TomCar": 2807,
        "Lely": 2808,
        "Vickers-EASAMS": 2809,
        "MAN-Volkswagen": 2810,
        "IAME": 2811,
        "Hermann Paus Maschinenfabrik": 2812,
        "Choo Choo Customs": 2813,
        "Parker Brothers": 2814,
        "Invicta": 2815,
        "Xinkai": 2816,
        "Tedom": 2817,
        "Kingfisher Kustoms": 2818,
        "Pariss": 2819,
        "Maxxis": 2820,
        "Raleigh": 2821,
        "Aero Sport Concepts": 2822,
        "Bauer": 2823,
        "Jiangnan": 2824,
        "Xiali": 2825,
        "FAW-Mazda": 2826,
        "Guangzhou-Toyota": 2827,
        "Leblanc": 2828,
        "Haojue": 2832,
        "Minneapolis Steel & Machinery Company": 2833,
        "Praëm": 2837,
        "SYM": 2838,
        "American Coach": 2839,
        "Anadolu Isuzu": 2840,
        "TKZ": 2841,
        "Zeus Twelve": 2842,
        "Fulu": 2843,
        "APTS": 2844,
        "Puch": 2845,
        "Worthington": 2846,
        "Nanjing-Yuejin": 2847,
        "Alexander": 2848,
        "GHH": 2849,
        "Einride": 2850,
        "Lauge Jensen": 2851,
        "Syrena": 2852,
        "BAIC": 2854,
        "Osaka Arsenal": 2855,
        "Seeker": 2856,
        "Taian Cadeer Geosynthetics": 2857,
        "Granton": 2858,
        "Bill Mitchell": 2859,
        "Dirt Freaks": 2860,
        "AeroMobil": 2861,
        "Delvano": 2862,
        "Uniti": 2863,
        "Arquus": 2864,
        "PSP": 2866,
        "Fantic Motor": 2868,
        "Hawtai": 2869,
        "Naja": 2870,
        "Weiss-Manfred-Pavesi": 2872,
        "MWG-MÁVAG": 2873,
        "EKSKO": 2874,
        "Kamei": 2875,
        "BMC": 2876,
        "ASCOD": 2877,
        "KADDB": 2878,
        "Royal Ordnance Factories": 2879,
        "Stihl": 2880,
        "Aultman-Taylor": 2881,
        "Moller": 2882,
        "Velie": 2884,
        "Ken Okuyama": 2885,
        "Murena": 2886,
        "Bestune": 2887,
        "TagAZ": 2888,
        "Action Power": 2889,
        "Weremczuk": 2890,
        "Chatenet": 2891,
        "Roshel": 2892,
        "White Western Star": 2894,
        "Ames Iron Works": 2895,
        "Gaggenau": 2896,
        "Dux": 2897,
        "Jinghua": 2898,
        "Disa": 2901,
        "Vincent": 2903,
        "Roco": 2904,
        "RAM Racing": 2905,
        "Leg Motor Sport": 2906,
        "Techno Pro Spirit": 2907,
        "Aero": 2908,
        "NCR": 2909,
        "Miura": 2910,
        "Zamyad": 2911,
        "Laffite": 2913,
        "Screamin' Blue": 2916,
        "Busted Knuckle": 2917,
        "EINSA": 2918,
        "Mototrans-Ducati": 2919,
        "M1NSK": 2920,
        "ZiD": 2921,
        "Rocar": 2922,
        "Mercenary Garage": 2923,
        "Gulf Craft": 2924,
        "Torino": 2925,
        "Barren Racer": 2926,
        "Gépébus": 2927,
        "Solbus": 2928,
        "Kelmark": 2929,
        "LCR": 2930,
        "StandartBio": 2931,
        "Stielow Engineering": 2932,
        "American Custom": 2933,
        "Foday": 2935,
        "MULAG": 2937,
        "ZVL": 2938,
        "Clayre & Eef": 2939,
        "Jankel": 2940,
        "Damascus": 2941,
        "Campbell-Napier-Railton": 2943,
        "Helem": 2944,
        "Niftylift": 2945,
        "Gumout": 2946,
        "Verge": 2947,
        "Merryweather & Sons": 2951,
        "Monster Sport": 2952,
        "Dinli": 2954,
        "Cleveland CycleWerks": 2955,
        "John Dodd": 2956,
        "Taian": 2958,
        "Fantuzzi": 2959,
        "Tokai": 2960,
        "Jerry Bickel": 2961,
        "Berna": 2962,
        "H.L. Yoh": 2963,
        "Genie": 2964,
        "Beml": 2965,
        "Donetskgormash": 2966,
        "HPD": 2968,
        "Moto Zodiaco": 2970,
        "Tamburini": 2971,
        "Toroidion": 2973,
        "Gas Monkey Garage": 2974,
        "Woodill": 2975,
        "Cocotaxi": 2976,
        "Zimmer": 2977,
        "Assist": 2978,
        "Yanmar": 2979,
        "Eco Log": 2980,
        "Foremost": 2981,
        "Sentinel Waggon Works": 2982,
        "Reload Motors": 2983,
        "Rial": 2984,
        "Jenz": 2985,
        "Berthoud": 2987,
        "W Racing Team": 2988,
        "Irving-Napier": 2989,
        "Leyat": 2990,
        "Mo.FAC": 2991,
        "Cobrasma": 2993,
        "Motorcraft": 2994,
        "David Brown": 2995,
        "Doble": 2996,
        "Bahrain 1 Racing": 2997,
        "Tim McAmis": 2998,
        "RH Racecars": 2999,
        "Larry Jeffers": 3000,
        "DFSK": 3001,
        "Wuhan Guide Infrared": 3002,
        "Pegasus": 3005,
        "Bolwell": 3006,
        "Rheinstahl-Hanomag": 3008,
        "Changhe-Suzuki": 3010,
        "KSR Moto": 3011,
        "ZTS-OTS": 3012,
        "J.D. Adams & Company": 3013,
        "Schuppan": 3015,
        "Panther Airboats": 3016,
        "Kustom Coach Werks": 3017,
        "Pete Farber Racing": 3020,
        "Polar Cycles": 3021,
        "Daymak": 3022,
        "Marketeer": 3023,
        "Bensen": 3024,
        "Wallis": 3025,
        "Ushakov": 3026,
        "Seawind International": 3027,
        "Pro Boat": 3029,
        "McNeil Island Penitentiary": 3030,
        "Bennie": 3031,
        "SECAN": 3032,
        "Franz Kruckenberg": 3033,
        "Kalinin Carriage Works": 3034,
        "Magnum Marine": 3035,
        "Yachting Developments": 3036,
        "Triton": 3037,
        "Hybrid Air Vehicles": 3038,
        "Seabreacher": 3040,
        "Innespace": 3041,
        "Avondale": 3042,
        "Donzi": 3043,
        "Sunseeker": 3044,
        "Jones, Turner and Evans": 3045,
        "Garrett & Eastwick": 3047,
        "William & Alfred Kitching": 3048,
        "E.B. Wilson and Company": 3049,
        "Neilson, Reid & Co.": 3050,
        "Pipistrel": 3052,
        "Flight Design": 3053,
        "Edgley": 3054,
        "Volocopter": 3055,
        "JMB Aircraft": 3056,
        "Skyworks": 3057,
        "Mosquito": 3058,
        "AGO": 3059,
        "Friedrichshafen": 3060,
        "Zeppelin-Staaken": 3061,
        "H.R. Dunham & Co.": 3062,
        "Yermolayev": 3063,
        "Revell": 3064,
        "Reberry": 3065,
        "Blackwood & Gordon": 3066,
        "Burnham, Parry, Williams & Company": 3067,
        "Newag": 3068,
        "Hudswell Clarke": 3070,
        "Neilson and Company": 3071,
        "Missouri Valley Bridge": 3072,
        "Alberta Equipment Centre": 3073,
        "Tom Bailey": 3074,
        "Diesel Locomotive Works": 3075,
        "Deutsche Werft": 3076,
        "Helibras": 3077,
        "The Columbia Group": 3078,
        "Jabiru": 3079,
        "Hiller": 3080,
        "Luft-Fahrzeug-Gesellschaft": 3083,
        "LearAvia": 3084,
        "Aviat": 3085,
        "Leonardo": 3086,
        "Zenith": 3087,
        "T.B. Seath & Co.": 3088,
        "Quickie": 3089,
        "Bücker": 3090,
        "Lockwood": 3091,
        "Grob": 3093,
        "Bristell": 3094,
        "Fouga": 3095,
        "Caproni Vizzola": 3096,
        "Caudron": 3097,
        "SubSonex": 3098,
        "Twin Vee": 3099,
        "Riostar": 3100,
        "Fountaine Pajot": 3101,
        "Mantetsu": 3102,
        "Tangshan Railway": 3103,
        "Cantieri Navali Odero": 3104,
        "Gunderson Inc.": 3105,
        "Mitsubishi-Rotem": 3106,
        "CSR": 3107,
        "Letov": 3108,
        "Top Rudder": 3109,
        "TL Ultralight": 3110,
        "Scully Bros": 3112,
        "Pattison Shipyard": 3113,
        "Gillingham and Winans": 3114,
        "Eclipse": 3115,
        "Lokomotivfabrik Krauss & Co.": 3116,
        "Weserwerft Minden": 3117,
        "Farmtruck and AZN": 3118,
        "ADtranz-Siemens-Hellenic Shipyards": 3119,
        "Holyhead Marine": 3120,
        "Malaguti": 3121,
        "Harris": 3122,
        "MTM": 3124,
        "CASC": 3125,
        "Todd Pacific Shipyards": 3126,
        "Guimbal": 3127,
        "Lohr": 3128,
        "PAC": 3129,
        "Candi Pasifik": 3130,
        "Sifang Locomotive Works": 3131,
        "Kalmar Verkstad": 3132,
        "CKP Plastics": 3133,
        "IKK": 3134,
        "Dalian Locomotive Works": 3135,
        "Alabama Shipyard": 3138,
        "Chemins de fer de l'Est": 3140,
        "Impex": 3142,
        "Kotschenreuther": 3143,
        "Ploeger": 3144,
        "SAAS": 3145,
        "Beijing Subway Rolling Stock": 3146,
        "British Thomson-Houston": 3147,
        "Coalbrookdale Company": 3148,
        "Charles Roberts & Company": 3151,
        "TVS": 3154,
        "Frauscher": 3155,
        "Rutan": 3156,
        "Aggregat": 3157,
        "IodaRacing": 3158,
        "Aeroboat": 3159,
        "DCB": 3160,
        "Vector Powerboats": 3161,
        "SpaceX": 3162,
        "Kolomna Locomotive Works": 3163,
        "NMC-Wollard": 3167,
        "Helio": 3168,
        "Jodel": 3169,
        "Mukogawa Sharyo": 3170,
        "Vympel Shipyard": 3171,
        "Tobu": 3172,
        "Pasped": 3173,
        "Cos.Mo.S": 3174,
        "Litton Systems": 3175,
        "Hitachi Zosen": 3176,
        "AquaCraft": 3177,
        "Korea Tacoma Marine Industries": 3181,
        "Șantierul Naval Oltenița": 3183,
        "Brooks Locomotive Works": 3185,
        "Forquenot": 3186,
        "Norris Locomotive Works": 3187,
        "Eveleigh Railway Workshops": 3188,
        "United States Coast Guard Yard": 3189,
        "Adria": 3190,
        "Vityaz": 3191,
        "Vogele": 3192,
        "ArianeGroup": 3193,
        "Anniston Army Depot": 3194,
        "Azimut": 3196,
        "Fiat-Materfer": 3197,
        "EIKON": 3198,
        "Ferrostaal": 3199,
        "Northrop-Loral": 3200,
        "Petronas": 3202,
        "Volteco": 3204,
        "FGC": 3206,
        "Cruise": 3207,
        "Doppelmayr": 3210,
        "So-Cal": 3211,
        "Oberschlesien Eisenwerk": 3212,
        "DFW": 3213,
        "FNM": 3214,
        "Schiebel": 3215,
        "Camair": 3218,
        "Breda/OM": 3219,
        "Sredne-Nevsky Shipyard": 3220,
        "Stocznia Marynarki Wojennej": 3221,
        "Umoe Mandal": 3222,
        "STX Europe": 3223,
        "Nordseewerke": 3224,
        "STX Finland": 3225,
        "ThyssenKrupp Marine Systems": 3226,
        "Saint John Shipbuilding": 3227,
        "Casey Currie Motorsports": 3229,
        "Fairmont": 3230,
        "Eshelman": 3231,
        "VNIITE": 3232,
        "Andy Barcheck": 3233,
        "Mignet": 3234,
        "Metal Aircraft Corporation": 3235,
        "Millog": 3236,
        "Waggonfabrik Talbot": 3237,
        "Werkspoor": 3238,
        "Ray Racecar Engineering": 3239,
        "Jeffrey": 3240,
        "Hong Kong and Whampoa Dock": 3241,
        "Normet": 3243,
        "Hisun": 3244,
        "Blata": 3245,
        "National Steel and Shipbuilding Company": 3246,
        "Canadian Locomotive Company": 3248,
        "Cadbury": 3249,
        "Brisbane Tramway Co": 3250,
        "Socimi": 3251,
        "Sumidagawa Shipyard": 3253,
        "Piasecki": 3255,
        "Brissonneau and Lotz-CIMT": 3256,
        "Kanagawa Shipbuilding": 3257,
        "Stockton Construction": 3258,
        "SVA": 3259,
        "Wiemann": 3260,
        "Siebel Flugzeugwerke": 3262,
        "Dr Liptak & Co": 3263,
        "Astrakhan Shipyard": 3265,
        "CGO": 3266,
        "SCHÖMA": 3267,
        "Hurst Performance": 3270,
        "FS Yachts": 3272,
        "Arnolt Bristol": 3274,
        "Qvale": 3275,
        "Acadian": 3276,
        "Abarth-Simca": 3277,
        "OKB-1": 3279,
        "Transtech": 3284,
        "Lektro": 3285,
        "Luda Shipyard": 3286,
        "Sumitomo": 3287,
        "Orkney": 3289,
        "GRSE": 3290,
        "Watercraft of Molesey": 3291,
        "CSSC": 3292,
        "Arsenal de Cherbourg": 3293,
        "CKB Neptun": 3294,
        "RiMO": 3295,
        "Aquanaut": 3296,
        "Roper": 3297,
        "Ashford Works": 3298,
        "Union Giesserei": 3299,
        "EGO": 3302,
        "Klemm": 3303,
        "WSK-Mielec": 3304,
        "Kaiserliche Werft Danzig": 3305,
        "John Cockerill": 3306,
        "LV-Sayre Locomotive Works": 3307,
        "Adam": 3308,
        "Wales & Edwards": 3309,
        "Le Matériel de Traction Électrique": 3310,
        "Classic Trolley": 3311,
        "Fiat-Breda": 3312,
        "Corifer": 3313,
        "Pella Shipyard": 3314,
        "Scoot Sports": 3315,
        "NEBB": 3316,
        "North Sea Boats": 3318,
        "Jurisch": 3320,
        "Etrich": 3321,
        "Hansa-Brandenburg": 3322,
        "Zhong Tian Guide": 3323,
        "Yanjing": 3325,
        "Reading": 3326,
        "RTRI": 3329,
        "JAMSTEC": 3330,
        "ECA Group": 3331,
        "Atlas Elektronik": 3332,
        "WHOI": 3333,
        "CALT": 3334,
        "RKK Energia": 3335,
        "Azov Shipyard": 3336,
        "Muggiano Shipyard": 3337,
        "Bristol Spaceplanes": 3338,
        "Scaled Composites": 3339,
        "Escape Dynamics": 3340,
        "NVA": 3342,
        "Huangzhou Shipyard": 3343,
        "ARMT": 3345,
        "CASIC": 3346,
        "Bani Hashim Defense Industrial Complex": 3347,
        "E.P. Industries": 3348,
        "Eisenbahnwerkstätte Neu-Sandez": 3350,
        "Siemens-Schuckert": 3351,
        "Mariana Bahagia": 3352,
        "Noahtu Shipyard": 3353,
        "Roger Clark Motorsport": 3354,
        "Giocattolo": 3357,
        "Putilovsky Plant": 3358,
        "Minelli": 3359,
        "Kaiser Shipyards": 3361,
        "Tampa Shipbuilding Company": 3362,
        "SINAW": 3363,
        "Starcraft": 3364,
        "Asano Shipbuilding Company": 3365,
        "Showa-Nakajima": 3366,
        "William Beardmore and Company": 3367,
        "Scotts Shipbuilding and Engineering": 3368,
        "Uraga Dock Company": 3369,
        "Freeport Shipyard": 3370,
        "Deschimag": 3371,
        "Palmers": 3372,
        "Elco": 3373,
        "Electric Boat Company": 3374,
        "Charleston Navy Yard": 3375,
        "Hatsudoki Seizo": 3376,
        "Osaka Zosen": 3377,
        "PolyTech": 3379,
        "Flender Werft": 3381,
        "Norfolk Naval Shipyard": 3383,
        "Neafie & Levy": 3384,
        "David Wardale": 3385,
        "American Coal Enterprises": 3387,
        "Transnet Freight Rail": 3388,
        "Schenectady Locomotive Works": 3389,
        "Scomi": 3390,
        "Maymaksan Shipyard": 3391,
        "Robb Caledon Shipbuilders": 3392,
        "McDermott Shipyard": 3393,
        "Smit": 3394,
        "J.H. van Eijk & Zonen": 3395,
        "Petrozavod": 3396,
        "Krasnoyarsk Shipyard": 3398,
        "Brodogradilište Tito": 3400,
        "Dzerzhinsky Machine-Building Plant": 3401,
        "Pinsk Shipbuilding-Repair Plant": 3402,
        "Schiffswerft Edgar Andre": 3403,
        "USSZ": 3405,
        "Chkalov Shipyard": 3406,
        "Gomel Shipbuilding-Repair Plant": 3407,
        "Sosnovsky Shipbuilding Plant": 3408,
        "Nizhegorodsky Teplokhod": 3409,
        "Novoladozhsky Shipbuilding Plant": 3410,
        "Kashirsky Shipbuilding Plant": 3411,
        "S. McKnight & Co.": 3412,
        "Ramage & Ferguson": 3413,
        "Sir Raylton Dixon & Co.": 3414,
        "Milford Haven Shipbuilding": 3416,
        "Earle's Shipbuilding": 3417,
        "Korean Air": 3418,
        "RАМТА": 3419,
        "Electric Launch Company": 3420,
        "Talbot-Matra": 3421,
        "Dewoitine": 3422,
        "Neptun Werft": 3423,
        "SNCAN": 3424,
        "Koolhoven": 3425,
        "Arsenal-Delanne": 3426,
        "Paxster": 3428,
        "Ambrosini": 3429,
        "SNCAO": 3430,
        "Ministry of Works": 3431,
        "Four Winds": 3433,
        "Gates Learjet": 3434,
        "Socarenam": 3435,
        "Watercraft Marine": 3436,
        "HM Dockyard": 3437,
        "McTay Marine": 3438,
        "Oerlikon Contraves": 3439,
        "Raytheon": 3440,
        "SNIAS": 3441,
        "Eurosam": 3442,
        "Stemme": 3443,
        "Bayerischer Armee-Kraftwagen-Park 20": 3445,
        "Caloi": 3446,
        "Hanwha": 3447,
        "AMX International": 3451,
        "Pindad": 3452,
        "Egyptian Tank Factory": 3453,
        "IAIO": 3454,
        "Marine Industries Organization": 3455,
        "Garage RCR": 3456,
        "DCN": 3457,
        "CNB": 3458,
        "FAW": 3459,
        "MIIGA": 3460,
        "Sokol": 3461,
        "Pyongsang": 3462,
        "DirecTV": 3464,
        "Grumman American": 3465,
        "Kawasaki-Kinki Sharyo": 3466,
        "Exceed RC": 3467,
        "Leadfinger Racing": 3468,
        "Central RC": 3469,
        "PROTOform": 3470,
        "TRT-Technik": 3471,
        "Team Titan": 3472,
        "MCD Racing": 3473,
        "Burlak": 3474,
        "Corvus": 3477,
        "Blériot-SPAD": 3478,
        "CMC": 3479,
        "Tecnomar": 3480,
        "Maschinenbauanstalt Übigau": 3481,
        "Mullins": 3482,
        "Lürssen": 3483,
        "Rockwell-MBB": 3486,
        "Blue Heron": 3492,
        "Ulstein Verft": 3493,
        "Sletta Båtbyggeri": 3494,
        "Cenal Shipyard": 3495,
        "Simek": 3496,
        "Selfa Arctic": 3497,
        "Moen Marin": 3498,
        "Newcastle Manufacturing Company": 3500,
        "Gloster Saro": 3501,
        "EMZ Attraktsion": 3503,
        "Temerland": 3504,
        "NZR Addington Works": 3506,
        "NZR Hutt Works": 3507,
        "WB Electronics": 3509,
        "Milwaukee Road": 3510,
        "Loral": 3511,
        "speedART": 3515,
        "GreenGT": 3516,
        "Cigarette": 3517,
        "Horizon": 3518,
        "Christie": 3519,
        "Skater": 3520,
        "MG-Lola": 3522,
        "Carminati & Toselli": 3523,
        "Rheinmetall-Krupp": 3526,
        "Lycan": 3527,
        "Åkers Krutbruk": 3528,
        "Vagonmash-Škoda": 3529,
        "ADtranz-Bombardier": 3530,
        "Kelly & Son": 3531,
        "Ryans Rod & Kustom": 3532,
        "Eddie's Rod & Custom": 3533,
        "DEVCOM": 3535,
        "FVRDE": 3536,
        "NRAK": 3537,
        "ÖAF": 3540,
        "Austro-Fiat": 3541,
        "Regia Navale": 3544,
        "Ruston & Hornsby": 3545,
        "Yuejin": 3546,
        "Murty Brothers": 3547,
        "MVEE": 3548,
        "YPA": 3549,
        "RNAS Kingsnorth": 3552,
        "Clermont": 3554,
        "British Royal Armored Corps": 3555,
        "Liberty": 3556,
        "Zini": 3557,
        "Gavalov": 3558,
        "TsAKB": 3559,
        "BVLGARI": 3560,
        "Respirator-Gamma": 3561,
        "JNA": 3563,
        "Monarch": 3565,
        "Meteor": 3566,
        "Orizzonte Sistemi Navali": 3567,
        "Horizon SAS and Fincantieri": 3568,
        "Alco-GE": 3569,
        "BS Napoletani": 3572,
        "Yamal": 3574,
        "Force": 3575,
        "Canadian Vickers": 3576,
        "Alexander Stephen and Sons": 3577,
        "Fijenoord": 3578,
        "Van Berkel": 3579,
        "Brielmaier": 3580,
        "Lisunov": 3581,
        "National": 3582,
        "Potez": 3586,
        "Montesa": 3587,
        "Qishuyan Locomotive Works": 3590,
        "South African Railways": 3592,
        "Hilding Carlsson": 3593,
        "FURY": 3594,
        "Perrywinkle Customs": 3595,
        "Esprit": 3596,
        "Aeroprakt": 3598,
        "Bellanca": 3599,
        "BJJR": 3600,
        "Blackwing": 3601,
        "Chilton": 3602,
        "Karma": 3604,
        "Fuller/Roberts": 3605,
        "Dragmaster": 3606,
        "TRAK": 3607,
        "Wild": 3608,
        "Wedell-Williams": 3609,
        "Santos-Dumont": 3610,
        "Partenavia": 3611,
        "Noorduyn": 3612,
        "Nardi": 3613,
        "Petrovich": 3614,
        "Münch": 3615,
        "Fimap": 3616,
        "Volare": 3617,
        "Pulse": 3618,
        "Guizhou": 3623,
        "Alexandrovsky Machine-Building Plant": 3624,
        "CMA": 3625,
        "Gdansk Shipyard": 3626,
        "Timor": 3629,
        "Kei Office": 3631,
        "CCFP": 3632,
        "Afeela": 3633,
        "Top Fuel Racing": 3634,
        "HESA": 3635,
        "Wayne": 3638,
        "Dessauer Waggonfabrik": 3639,
        "Miss": 3640,
        "Aixiang": 3641,
        "Marietta Manufacturing Co.": 3642,
        "Noell": 3643,
        "Siton": 3645,
        "Sandvik": 3646,
        "Perspective Technologies": 3647,
        "Drydocks World": 3648,
        "UMM": 3649,
        "Sears": 3650,
        "Chevron": 3651,
        "Kaiser": 3652,
        "Beaver": 3653,
        "MTrans": 3655,
        "JR East": 3656,
        "Hankyu": 3657,
        "Naniwa Koki-Nippon Sharyo": 3658,
        "Alna Koki-Tokyu": 3659,
        "Teledyne": 3660,
        "Germain": 3661,
        "U-Boot": 3662,
        "Bachem": 3663,
        "SNCAC": 3666,
        "Estrema": 3667,
        "Teijon Tehtaat": 3668,
        "Rail King": 3671,
        "Xiaomi": 3672,
        "MBK": 3673,
        "Lamera": 3674,
        "Aurus": 3675,
        "KGM": 3676,
        "American Car Company": 3679,
        "Transitier": 3680,
        "Rikugun": 3682,
        "SAAB-Scania": 3683,
        "Amiot": 3685,
        "CAMCO": 3686,
        "Osaka Iron Works": 3687,
        "Gebrüder Sachsenberg AG": 3688,
        "RB": 3689,
        "Kick Sauber": 3690,
        "Lonking": 3691,
        "Westport Yachts": 3692,
        "Italcantieri": 3694,
        "Engin de Reconnaissance Amphibie de Comb": 3695,
        "Vignale": 3696,
        "Belogorodskaya Shipyard": 3697,
        "Matveyev": 3698,
        "Crespi": 3700,
        "ZX Auto": 3701,
        "Dongfeng-Fukang": 3703,
        "SEPTA": 3705,
        "Avatr": 3706,
        "Changan Nevo": 3709,
        "Changan-Oushang": 3710,
        "Fangchengbao": 3713,
        "Jetour": 3714,
        "Chery-Jaguar": 3715,
        "Turk Fiat": 3717,
        "Wallis and Steevens": 3718,
        "Lansing Bagnall": 3719,
        "Royal IHC": 3720,
        "Wahoo!": 3721,
        "Flender Werke": 3723,
        "L3Harris": 3724,
        "GKN": 3725,
        "Steinwinter": 3726,
        "SEAC": 3727,
        "TARZ": 3728,
        "John I. Thornycroft Ltd.": 3729,
        "Fordson-Putilovets": 3731,
        "Kawasaki-Kobe Shipyard": 3732,
        "Niigata Engineering": 3736,
        "André Koechlin & Cie": 3737,
        "Fives-Lille": 3738,
        "Little Tikes": 3739,
        "NZR Petone Works": 3740,
        "Union Carriage & Wagon": 3741,
        "Daelim": 3742,
        "MA-DE studio": 3743,
        "Horizon Motorsports": 3749,
        "Tatra-Yug": 3750,
        "WUMAG": 3751,
        "Eltim": 3752,
        "Aeritalia": 3753,
        "Astra IVA": 3755,
        "William Gray & Company": 3756,
        "North American-Rockwell": 3758,
        "Nilu": 3759,
        "Jewett Car Company": 3760,
        "IH Farmall": 3761,
        "Ferguson Brothers": 3762,
        "Skipasýn-Icelandic": 3763,
        "RML": 3764,
        "Lindberg": 3766,
        "Buffalo Motor Cars": 3767,
        "Knight & Carver": 3768,
        "Waggonfabrik Rohrbacher": 3769,
        "Merlo": 3771,
        "Sennebogen": 3772,
        "Mizuno": 3773,
        "Bisimoto": 3774,
        "Sedena-Henschel": 3775,
        "Glenn L. Martin Company": 3777,
        "CASA": 3781,
        "ISBI": 3782,
        "Formula": 3784,
        "Volga Shipyard": 3785,
        "Dundee Shipbuilders Company": 3787,
        "Sun Tracker": 3788,
        "Abu Dhabi MAR": 3789,
        "Solid Craft": 3790,
        "Kovrovets": 3791,
        "KZET": 3792,
        "TWR": 3793,
        "AGCO-Allis": 3794,
        "BKM": 3795,
        "TrolZa": 3797,
        "American Ship Building Company": 3798,
        "General Engineering and Dry Dock Co.": 3799,
        "Oltcit": 3801,
        "Yaroslavl Shipyard": 3802,
        "KAZ": 3805,
        "UTV International": 3807,
        "Luganskiy Zavod": 3808,
        "Duqueine": 3810,
        "Qiantu": 3811,
        "Engler": 3812,
        "Rossa": 3813,
        "Suzusho": 3814,
        "Magpul": 3815,
        "Aeros": 3818,
        "Cosmos ULM": 3819,
        "Persu": 3820,
        "STG Tracker": 3821,
        "Saroléa": 3823,
        "YaMZ": 3825,
        "GEM": 3826,
        "NEXAT": 3827,
        "Golden Technologies": 3829,
        "Collino": 3830,
        "Minsheng": 3833,
        "Pawling & Harnischfeger": 3834,
        "Baume-Marpent": 3836,
        "Brown, Marshalls and Co.": 3838,
        "MoAZ": 3839,
        "Benz-Gaggenau": 3844,
        "Beiben": 3845,
        "Ateliers de Godarville": 3846,
        "KhAI": 3847,
        "Yasinovatsky Machine-Building Plant": 3848,
        "Hvide Sande Shipyard": 3849,
        "SVARZ": 3850,
        "Urtrak": 3851,
        "Kalinin": 3852,
        "Sony": 3854,
        "Lordstown": 3857,
        "TLD": 3863,
        "Ringhoffer": 3864,
        "Stavostroj": 3865,
        "MSSZ": 3866,
        "Little Giant": 3867,
        "Warnowwerft Warnemünde": 3870,
        "Obuda Hajogyar": 3871,
        "Oka Shipyard": 3872,
        "Volgograd Shipbuilding Plant": 3873,
        "Nordsøværftet": 3874,
        "Incat": 3875,
        "MacDon": 3876,
        "Marc Philipp Gemballa": 3877,
        "OKB Tekhnika": 3879,
        "UZGA": 3880,
        "René Bonnet": 3882,
        "BenSopra": 3883,
        "Martin Jetpack": 3885,
        "Nuffield Mechanisation and Aero": 3886,
        "Falcon Boats": 3889,
        "Skeeter": 3890,
        "Lokomotivfabrik der StEG": 3891,
        "Semovente": 3897,
        "Taylorcraft": 3899,
        "Pressed Steel Car Co": 3900,
        "General Motors": 3901,
        "Nichols Bros. Boatbuilders": 3906,
        "DMC": 3917,
        "DeLorean": 3920,
        "Metro-Cammell London Underground": 3923,
        "Boston Naval Shipyard": 3933,
        "Chery-Land Rover": 3934,
        "Relay": 3937,
        "Cobus": 3938,
        "Garford": 3940,
        "Brantly": 3943,
        "EMW": 3945,
        "Brockway-Indiana": 3951,
        "American Austin": 3952,
        "Funko": 3955,
        "Holiday Rambler": 3956,
        "CZ Loko": 3960,
        "Bailon Custom Shop": 3961,
        "DJI": 3966,
        "SS Active": 3971,
        "Classic Car Studio": 3972,
        "Izukyu": 3974,
        "Nordhavn": 3975,
        "Lien Hwa": 3978,
        "Formosa": 3979,
        "Hershine": 3980,
        "Navigator": 3981,
        "Ocean Yachts": 3982,
        "Yamanishi": 3985,
        "DAMD": 3986,
        "RouteKS": 3987,
        "Honeywell": 3989,
        "Dynamic Structures": 3994,
        "FNSS Defence Systems": 3996,
        "Zwygarts Hot Rodz": 3998,
        "Mehari Club Cassis": 3999,
        "United Shoe Machinery Corporation": 4001,
        "Astra": 4002,
        "Bombay Tramway Company": 4003,
        "Leapmotor": 4004,
        "ONVO": 4005,
        "Voyah": 4006,
        "Changan Mazda": 4009,
        "Defenture": 4015,
        "Zeppelin Luftschifftechnik": 4016,
        "Tracker Boats": 4017,
        "Levingston Shipbuilding Company": 4019,
        "MEC": 4024,
        "Zero Zero Robotics": 4028,
        "DuSold Designs": 4031,
        "Ordnance Readiness Development Center": 4032,
        "American Legends": 4044,
        "Touring Superleggera": 4048,
        "ASA": 4049,
        "Nardone": 4051,
        "Frank Stephenson's": 4052,
        "Eccentrica": 4056,
        "Tokchon Automobile Factory": 4063,
        "James Pollock & Sons": 4068,
        "Rumpler Flugzeugwerke": 4079,
        "Modern Busbody": 4080,
        "Comeng": 4081,
        "La Brugeoise et Nivelles": 4082,
        "ABB Scandia": 4083,
        "CIMT": 4084,
        "Linke-Hofmann-Busch": 4085,
        "Boon and Co": 4086,
        "Strømmens Værksted": 4087,
        "Sorefame": 4088,
        "ZECO": 4089,
        "Mafersa": 4096,
        "GR": 4097,
        "Trust": 4100,
        "Baldwin-Lima-Hamilton Corporation": 4104,
        "Allan-Heemaf": 4106,
        "Brookville Equipment Corporation": 4108,
        "OKA": 4110,
        "Roanoke Shops": 4114,
        "Grant Locomotive Works": 4117,
        "Mantetsu Shahekou Works": 4119,
        "RKTs Progress": 4120,
        "Khrunichev": 4121,
        "NPO Molniya": 4122,
        "Voith": 4136,
        "Mason Machine Works": 4139,
        "National Railway Equipment": 4143,
        "Ransomes & Rapier": 4145,
        "Vulcan Iron Works": 4146,
        "Sharp, Stewart and Company": 4147,
        "AeroCad": 4154,
        "Marshutz and Cantrell": 4155,
        "Stoke Railway Works": 4156,
        "Golden Rock Railway Workshop": 4161,
        "Gateshead Works": 4173,
        "A. Goninan and Co.": 4176,
        "JM and I Shops": 4177,
        "Andrew Barclay Sons & Company": 4179,
        "Dübs and Company": 4180,
        "Aveling & Porter Works": 4181,
        "Garrett and Sons": 4182,
        "Fletcher, Jennings & Company": 4183,
        "Panzer": 4184,
        "ISRO": 4188,
        "Kerr, Stuart & Company": 4192,
        "Yo-Mobile": 4193,
        "Letenda": 4195,
        "Katharinahütte": 4199,
        "Metropolitan-Vickers": 4200,
        "George England and Company": 4204,
        "Ruwenhorst & Humbert": 4213,
        "Luidor": 4217,
        "Sonic": 4221,
        "A'PEXi": 4223,
        "Ateliers de la Dyle": 4224,
        "Arsenal Esteban de Luca": 4229,
        "Marion": 4231,
        "Garsite": 4236,
        "D. Wickham & Company": 4237,
        "Hitachi-Alstom": 4240,
        "Couillet": 4242,
        "Islington Works": 4243,
        "Chengdu Locomotive Works": 4247,
        "LeTourneau Technologies": 4249,
        "Kitson, Thompson and Hewitson": 4250,
        "VDV": 4259,
        "SIG": 4261,
        "Toshiba": 4264,
        "GEC": 4269,
        "DEVZ": 4270,
        "Casaralta": 4272,
        "Talbot-Bombardier": 4274,
        "Zongshen": 4275,
        "PROMAT": 4279,
        "GE-Erie": 4283,
        "Alsthom/MTE": 4284,
        "J. Reid": 4285,
        "Clayton Equipment Company": 4291,
        "Vredo": 4294,
        "Jinhui": 4295,
        "Șantierul Naval Constanța": 4299,
        "Teledyne FLIR": 4300,
        "Doosan DST": 4304,
        "TUSAŞ": 4305,
        "WZL2": 4310,
        "EADS": 4312,
        "Asisguard": 4314,
        "Second Economic Committee": 4315,
        "ABB": 4334,
        "Lvtong": 4336,
        "Excar": 4337,
        "Rheinmetall Landsysteme": 4346,
        "Kawasaki Shayro": 4361,
        "Softronic": 4362,
        "Lestrup Racing Team": 4369,
        "Bald Eagle Factory": 4370,
        "Alsthom-Atlantique": 4372,
        "NETA": 4374,
        "Deepal": 4375,
        "GAC Mitsubishi": 4377,
        "Scura Motorsport": 4389,
        "Tokyo Hatsudoki Corporation": 4397,
        "New York Naval Shipyard": 4400,
        "Ishihara Shipbuilding": 4406,
        "Evasive Motorsports": 4409,
        "BYP Racing & Developments": 4411,
        "Stinson": 4413,
        "M's Machine Works": 4414,
        "Leisure": 4415,
        "Blazin Rodz": 4416,
        "Barbara Custom Motorcycles": 4417,
        "Berthon Boat Company": 4418,
        "Viking Yachts": 4419,
        "Minsk": 4423,
        "Attacking the Clock Racing": 4428,
        "Cape Dory": 4431,
        "PTMZ": 4433,
        "Enovate": 4437,
        "Gorokhovetsky Shipyard": 4438,
        "Navol Oltenița": 4439,
        "David Bushnell": 4446,
        "Toyoko Sharyo": 4449,
        "New York Navy Yard": 4453,
        "Arrival": 4456,
        "CSBC Corporation": 4460,
        "J&J Motorsport": 4462,
        "Dream Project Racing": 4463,
        "Hardrace/JDMYard": 4464,
        "Xtreme GTR": 4465,
        "TCP-Magic": 4466,
        "Brough Superior": 4468,
        "Federal": 4470,
        "Puget Sound Bridge and Drydock Company": 4471,
        "Huangpu Shipyard": 4473,
        "Cantieri Riuniti dell'Adriatico": 4480,
        "C.S. Swan & Hunter": 4483,
        "Sierra-Sierra Enterprises": 4485,
        "Carroll Racing Development": 4487,
        "Caledon Shipbuilding & Engineering": 4488,
        "Great Lakes Engineering Works": 4489,
        "Kärcher": 4512,
        "Eastern Shipbuilding": 4514,
        "Cantieri del Tirreno": 4516,
        "Dalzavod": 4517,
        "Burevestnik": 4518,
        "Saint-Nazaire": 4520,
        "Chantiers et Ateliers Augustin Normand": 4521,
        "McCormick-Deering": 4522,
        "Belotti": 4523,
        "Arctic Trucks": 4525,
        "Adess": 4526,
        "Vickers Shipbuilding and Engineering": 4527,
        "Upper Clyde Shipbuilders": 4528,
        "Israel Shipyards": 4532,
        "Shipyard 61": 4533,
        "SibVPKneftegaz": 4534,
        "KONGSBERG": 4535,
        "Leonardo DRS": 4538,
        "Newport News": 4541,
        "Uffa Fox": 4542,
        "Chantiers Arman": 4545,
        "Sainty Shipbuilding": 4550,
        "Swan, Hunter & Wigham Richardson": 4552,
        "Hanjin Heavy Industries & Construction": 4561,
        "Kyle Mohan Racing": 4562,
        "FFF Drifting Department": 4563,
        "Drift Cave Motorsports": 4564,
        "RAD Industries": 4565,
        "Hateley Motorsports": 4566,
        "Papadakis Racing": 4567,
        "Josh Robinson Drift Racing": 4568,
        "HGK Motorsport": 4569,
        "Hotline Performance": 4570,
        "Designcraft Fabrication": 4572,
        "Barbarius Motorsports": 4573,
        "Donut Media": 4575,
        "G-Garage": 4576,
        "Horsepower Techs": 4577,
        "Rotem-Toshiba": 4582,
        "Bruce Roberts": 4591,
        "Mikoyan": 4593,
        "Crestliner": 4595,
        "Almaz": 4601,
        "Tula": 4602,
        "61 Communards": 4604,
        "Rodriquez": 4607,
        "Denza": 4609,
        "Baldwin Motorsports": 4611,
        "Spirit Marine": 4613,
        "Bertram": 4614,
        "Offshore Submersibles": 4615,
        "Stelato": 4616,
        "Heinz Manufacturing Company": 4619,
        "Tofu Auto Works": 4621,
        "Riddle Marine": 4623,
        "Layzell": 4625,
        "Geome": 4627,
        "Alweg": 4629,
        "Ghezzi & Brian": 4630,
        "Voxan": 4631,
        "Capricorn": 4632,
        "Ribcraft": 4638,
        "October Revolution Locomotive Works": 4640,
        "Toyo Tires Drift": 4642,
        "Shibatire": 4647,
        "Schieble": 4654,
        "S. Günthermann": 4655,
        "BBT Fabrications": 4657,
        "Wolfe Customs": 4658,
        "Maschinenfabrik Katharinenhütte": 4661,
        "OKB Korchagin": 4662,
        "HWA": 4668,
        "Bombardier / Canadair": 4669,
        "RA Florence Works": 4672,
        "Mason Bogie Locomotives": 4676,
        "Forney": 4677,
        "Emil Frey Racing": 4682,
        "Gundam": 4685,
        "Russell & Co": 4688,
        "Fat Five Racing": 4689,
        "TRA Kyoto": 4690,
        "101 Motorsport": 4691,
        "61 Communards Shipyard": 4692,
        "A1 Steam Locomotive Trust": 4693,
        "ALFA": 4695,
        "Almaz Shipyard": 4696,
        "Apollo Aircraft": 4697,
        "Arrow Development": 4698,
        "Arsenale di La Spezia": 4699,
        "Black Sea Shipyard": 4702,
        "Blokken Skipsverft": 4703,
        "Japan Fighter TMS": 4704,
        "Bosch": 4705,
        "box39": 4706,
        "Nine Elms Locomotive Works": 4707,
        "Browning Engineering Company": 4708,
        "Camden & Amboy Railroad": 4710,
        "Capacity Trucks": 4711,
        "Carnival Cruise Lines": 4712,
        "Carrington Slipways": 4713,
        "Versatile": 4714,
        "Composite FX": 4715,
        "Cooke and Dickson Locomotive Works": 4716,
        "Cusco Racing": 4717,
        "Freedom Cruise Line International": 4718,
        "DAOD": 4720,
        "De Dietrich Ferroviaire": 4721,
        "Dennis Eagle": 4722,
        "Deutsch-Bonnet": 4724,
        "DLR": 4725,
        "Dürkopp": 4728,
        "ErAZ": 4729,
        "EVA Racing": 4730,
        "Ferrovie dello Stato Italiane": 4731,
        "Vilebrequin": 4732,
        "Kokusai": 4733,
        "First Coast Shipbuilding": 4734,
        "Flettner": 4735,
        "Forward-Yamaha": 4736,
        "GAF": 4737,
        "Steyr-Daimler-Puch": 4738,
        "Giuseppe Pino": 4739,
        "Glastron": 4740,
        "GoldenWrench Supply": 4741,
        "Haynes": 4742,
        "Hendrickson": 4743,
        "Hitachi-Nippon Sharyo": 4744,
        "Hydraulic Supply Manufacturing Company": 4745,
        "Imabari Shipbuilding": 4746,
        "Ing. Livio Dante Porta & Co.": 4747,
        "Integral Coach Factory": 4748,
        "Ivanoff Hovercraft": 4750,
        "Jessop & Company": 4751,
        "Kalugaputmash": 4752,
        "Lagoon": 4754,
        "Lawil": 4755,
        "Lebaudy Frères": 4756,
        "Leyland DAF": 4757,
        "Lifelive Motorsport": 4758,
        "Lockheed Shipbuilding": 4759,
        "Sony Honda Mobility": 4760,
        "Luganskteplovoz": 4762,
        "Outspan": 4765,
        "Revellutions": 4766,
        "Thomas-Morse": 4767,
        "Vereinigte Flugtechnische Werke": 4768,
        "Wally Yachts": 4769,
        "Mauricia de Tiers": 4770,
        "MB Drilling Company": 4771,
        "MCB": 4773,
        "MS Aluminium boat": 4775,
        "Murmansk Shipyard": 4776,
        "VNIITransmash": 4777,
        "Nakamura Shipbuilding": 4778,
        "NEVS": 4779,
        "New York City Transit Authority": 4780,
        "Uras": 4782,
        "Norsafe": 4783,
        "Officina Meccanica della Stanga": 4784,
        "Oktyabrsky Shipyard": 4785,
        "Princess Yachts": 4786,
        "Pullman Company": 4787,
        "Purvis Navcon Shipyard Ltd.": 4788,
        "Result Japan": 4789,
        "Ruhrorter Schiffswerft": 4790,
        "Rybovich": 4791,
        "San Diego Marine": 4792,
        "Șantierul Naval Drobeta-Turnu Severin": 4793,
        "Shin Nihonkai Ferry": 4794,
        "SilkBlaze": 4795,
        "Süddeutsche Automobil-Fabrik": 4796,
        "Superior": 4797,
        "Timberjack": 4798,
        "Tobias Båt": 4799,
        "Toledo Shipbuilding Company": 4800,
        "Weins Toyota Kanagawa": 4801,
        "Vanden Plas": 4802,
        "Yangfan Shipping Group": 4803,
        "Zodiac Milpro": 4804,
        "Yanson": 4805,
        "Moravskoslezská vagónka": 4807,
        "Kalugatransmash": 4809,
        "Manning Wardle": 4810,
        "Bell Locomotive Works": 4811,
        "MCA": 4812,
        "Rexhall": 4813,
        "C-West": 4814,
        "Shahekou Works": 4815,
        "Societe des Batignolles": 4816,
        "Xugezhang Works": 4818,
        "PistenBully": 4821,
        "Volgograd Shipbuilding": 4823,
        "Parrot": 4824,
        "Aviakor": 4825,
        "Fiat Ferroviaria": 4826,
        "Đena Ship": 4827,
        "Arvou": 4831,
        "Racing Cafe D'z-garage": 4832,
        "New York Central Railroad": 4833,
        "Rad Rides by Troy": 4834,
        "The Lower Level Garage": 4835,
        "Timm Built Customs": 4836,
        "Lost Angels": 4838,
        "Shinjeong": 4839,
        "Adlerwerke": 4840,
        "Holgate Road Carriage Works": 4841,
        "SFCM": 4842,
        "Howe Racing Enterprises": 4843,
        "Mike Cope Race Cars": 4844,
        "VEB Waggonbau Görlitz": 4845,
        "Thaco": 4846,
        "SNCF": 4847,
        "Karlskrona Navy Yard": 4850,
        "ACL Technologies": 4851,
        "D-MAX": 4861,
        "DriftStar Works": 4862,
        "G.Meister": 4863,
        "Vehiql Racing": 4864,
        "MCR Factory": 4865,
        "Moore Dry Dock Company": 4872,
        "Northumberland Shipbuilding Co": 4887,
        "American Steel Barge Company": 4889,
        "Submarine Boat Company": 4891,
        "Revolution Helicopter Corp.": 4894,
        "Vertex": 4895,
        "N-Style": 4896,
        "TEC-ART'S": 4897,
        "Nichiei Racing Goodride": 4900,
        "Tacoma Boatbuilding Company": 4901,
        "fifteen52": 4904,
        "G.C. Kuhlman": 4905,
        "Garrett": 4906,
        "Tomos": 4909,
        "Town Life": 4910,
        "NEWING": 4911,
        "KRC Japan": 4912,
        "Art Machines": 4913,
        "AIMGAIN": 4915,
        "ARK Performance": 4916,
        "Garage Mak": 4917,
        "Sun Auto": 4918,
        "Voltex Racing": 4919,
        "Rev Speed": 4920,
        "FAUR": 4922,
        "Gordon-Keeble": 4923,
        "Pacific Racing Team": 4924,
        "WABCO": 4926,
        "MACK Defense": 4927,
        "Spiess": 4929,
        "Puritalia": 4950,
        "Hiroshima Toyota with Droo-P": 4951,
        "K'SPEC Motor Sports": 4952,
        "Kamui Produce": 4953,
        "LYZER": 4954,
        "Max Orido Racing": 4955,
        "N-style": 4956,
        "Origin Labo.": 4957,
        "Reverse Knuckle": 4958,
        "Sailun Tire Dixcel Motorsport": 4959,
        "Team Orange": 4960,
        "Valino": 4961,
        "Wisteria": 4962,
        "OTG Motor Sports": 4963,
        "ST-Garage": 4964,
        "Tanaka Engineering": 4965,
        "UP GARAGE": 4967,
        "Todd Dry Dock & Construction Co.": 4981,
        "Tianjin FAW": 4985,
        "Tianjin": 4988,
        "Yanpai": 4989,
        "FAW-Mercedes-Benz": 4990,
        "Evoluzione": 4991,
        "Huanghe": 4993,
        "Beijing-Jeep": 4995,
        "Alstom/CAF": 4998,
        "KNDS": 4999,
        "Sierra Space": 5000,
        "Neolix": 5001,
        "Hyundai Samho": 5003,
        "Shanxi Hangtian": 5005,
        "Tecno": 5006,
        "A.E. Goodwin": 5007,
        "BRX": 5008,
        "Schleicher": 5012,
        "Kremer": 5013,
        "Peter Cooper": 5018,
        "Fast-Chevrolet": 5019,
        "NAMI": 5021,
        "Nicolas": 5022,
        "NIII": 5025,
        "Visuva": 5026,
        "Sanfeng": 5029,
        "Star Trek": 5031,
        "Simon-Duplex": 5034,
        "Nostalgia Hot Rods": 5036,
        "Baldwin Locomotive Works - Westinghouse": 5038,
        "Alco-Schenectady": 5039,
        "Peckett and Sons": 5040,
        "Banaras Locomotive Works": 5042,
        "Lyudinovsky Locomotive Plant": 5044,
        "JSC Transmashholding": 5045,
        "Voroshilovgrad Locomotive Factory": 5049,
        "AMS Performance": 5052,
        "Pannonia": 5053,
        "American Bridge Company": 5055,
        "Costruzioni Meccaniche Aeronautica": 5060,
        "Japan Marine United": 5061,
        "IHI Marine United": 5062,
        "IAI-Ramta": 5065,
        "CJ Race Cars": 5066,
        "Danton Arts Kustoms": 5069,
        "ČKD-Siemens-ADtranz": 5074,
        "TAZ Škoda": 5075,
        "Ferrante Design": 5076,
        "Hudong-Zhonghua Shipyard": 5077,
        "KONČAR": 5078,
        "Practika": 5079,
        "Rauma Repola": 5080,
        "Autodelta": 5081,
        "Fisher Boat Works": 5084,
        "Panssarikeskuskorjaamo": 5087,
        "Uzina Mecanică București": 5088,
        "Yokohama Dock Company": 5089,
        "Ingenieurskantoor voor Scheepsbouw": 5093,
        "Avintia Racing": 5094,
        "MACOSA": 5096,
        "Meinfesa": 5097,
        "Eidgenössische Konstruktionswerkstätte": 5098,
        "Maschinenfabrik Oerlikon": 5099,
        "Gräf & Stift": 5100,
        "BBÖ": 5102,
        "Robert Allan": 5104,
        "ZIYAN": 5106,
        "Pražské Benátky": 5107,
        "VEB Yachtwerft Berlin": 5108,
        "Kellison": 5109,
        "Neoteric": 5111,
        "Waaijenberg": 5112,
        "Russkaya Mekhanika": 5113,
        "Carlex Design": 5114,
        "Apocalypse": 5116,
        "Vogue": 5117,
        "HSKRC": 5119,
        "Green Sky Adventures": 5120,
        "Northrop-McDonnell Douglas": 5121,
        "QinetiQ": 5122,
        "Bergeron Machine Shop": 5123,
        "Oregon Shipbuilding Corporation": 5124,
        "K-1": 5126,
        "Nintendo": 5127,
        "Shipyard De Hoop": 5131,
        "Custom Shrimp": 5132,
        "Diamondback Airboats": 5149,
    };

    // Check if an image URL exists by making a HEAD request
    const checkImage = async (make, countryCode = null, logoId = null) => {
        // Numeric names must not be mistaken for another make's logo ID
        if(logoId === null && /^\d+$/.test(make)) return null;
        const logoBaseUrl = window.location.protocol + '//' + window.location.hostname;
        const makeWithHyphen = make.replace('/', '-'); // Replace slash with hyphen for logo search
        const tryUrls = [];

        if(logoId !== null) {
            tryUrls.push(`${logoBaseUrl}/logos/${logoId}.png`);
        } else tryUrls.push(
            `${logoBaseUrl}/logos/${encodeURIComponent(make)}.png`, // Try the make name as is in the URL
            `${logoBaseUrl}/logos/${encodeURIComponent(removeAccents(make))}.png`, // Try the make name without accents in the URL
            `${logoBaseUrl}/logos/${encodeURIComponent(makeWithHyphen)}.png`, // Try with hyphen
            `${logoBaseUrl}/logos/${encodeURIComponent(removeAccents(makeWithHyphen))}.png` // Try with hyphen and without accents
        );

        for(const url of new Set(tryUrls)) {
            const exists = await new Promise((resolve) => {
                GM_xmlhttpRequest({
                    method: 'HEAD',
                    url: url,
                    timeout: 3000,
                    onload: (response) => resolve(response.status === 200),
                    onerror: () => resolve(false),
                    ontimeout: () => resolve(false),
                    onabort: () => resolve(false)
                });
            });
            if(exists) return url;
        }
        return null;
    };

    // Create a link element for titles with hover underline effect
    const createTitleLink = (text, url) => {
        const linkElement = document.createElement('a');
        linkElement.href = url;
        linkElement.textContent = text;
        Object.assign(linkElement.style, {
            color: 'inherit',
            fontSize: '1em',
            fontWeight: 'normal',
            textDecoration: 'none' // No default underline
        });
        linkElement.onmouseover = () => { linkElement.style.textDecoration = 'underline'; };
        linkElement.onmouseout = () => { linkElement.style.textDecoration = 'none'; };
        return linkElement;
    };

    // Exceptions for specific makes
    const exceptions = (candidate, originCountryCode) => {
        let logoUrl = '';
        let linkUrl = '';
        let textLinkUrl = '';
        let noLogo = false;
        switch(candidate) {
            case 'Puma':
                if(originCountryCode === 'IT') {
                    logoUrl = 'https://igcd.net/logos/Pumait.png';
                }
                linkUrl = `https://igcd.net/marque.php?id=${encodeURIComponent(candidate)}`;
                if(originCountryCode) linkUrl += `&pays=${originCountryCode}`;
                break;
            case 'Șantierul Naval Oltenița':
                textLinkUrl = 'https://igcd.net/search.php?title=antierul+Naval+Olten&type=vehicules';
                break;
            case 'Đuro Đaković':
                linkUrl = `https://igcd.net/marque.php?id=%26%23272%3Buro+%26%23272%3Bakovi%26%23263%3B`;
                textLinkUrl = 'https://igcd.net/search.php?title=akovi&type=vehicules';
                if(originCountryCode) linkUrl += `&pays=${originCountryCode}`;
                break;
            case 'Konštrukta Trenčín':
                linkUrl = `https://igcd.net/marque.php?id=Kon%C5%A1trukta+Tren%26%23269%3B%C3%ADn`;
                textLinkUrl = 'https://igcd.net/search.php?title=Kon%C5%A1trukta&type=vehicules';
                if(originCountryCode) linkUrl += `&pays=${originCountryCode}`;
                break;
        }
        return {logoUrl, linkUrl, textLinkUrl, noLogo};
    };

    const fictionalVehicleCacheKey = 'igcd-enhancements-fictional-vehicles-v1';
    const fictionalVehicleCatalogUrl = 'https://raw.githubusercontent.com/Klumb3r/IGCD-Enhancements/main/IGCD-Fictional-Makes.json';
    let fictionalVehicleDataPromise;

    const parseFictionalVehicleData = (text) => {
        const data = JSON.parse(text.replace(/^\uFEFF/, ''));
        if (data?.schemaVersion !== 1 || !data.franchises || typeof data.franchises !== 'object' || Array.isArray(data.franchises)) {
            throw new Error('Invalid fictional vehicle catalog');
        }
        for (const franchise of Object.values(data.franchises)) {
            if (!franchise || !Array.isArray(franchise.gameIds) ||
                !franchise.gameIds.every(id => Number.isSafeInteger(id) && id > 0) ||
                typeof franchise.logoBaseUrl !== 'string' ||
                !franchise.makes || typeof franchise.makes !== 'object' || Array.isArray(franchise.makes) ||
                !franchise.vehicleIds || typeof franchise.vehicleIds !== 'object' || Array.isArray(franchise.vehicleIds)) {
                throw new Error('Invalid fictional vehicle franchise');
            }
            if (new URL(franchise.logoBaseUrl).protocol !== 'https:') throw new Error('Invalid logo base URL');
            for (const [name, make] of Object.entries(franchise.makes)) {
                if (!name || !make || typeof make.logo !== 'string' || !make.logo ||
                    (make.displayName !== undefined && typeof make.displayName !== 'string') ||
                    ['aliases', 'matchNames', 'classes'].some(key => make[key] !== undefined &&
                        (!Array.isArray(make[key]) || !make[key].every(value => typeof value === 'string' && value)))) {
                    throw new Error('Invalid fictional make');
                }
                if (new URL(make.logo, franchise.logoBaseUrl).protocol !== 'https:') throw new Error('Invalid logo URL');
            }
            for (const [name, ids] of Object.entries(franchise.vehicleIds)) {
                if (!Object.prototype.hasOwnProperty.call(franchise.makes, name) || !Array.isArray(ids) ||
                    !ids.every(id => Number.isSafeInteger(id) && id > 0)) {
                    throw new Error('Invalid manual vehicle IDs');
                }
            }
        }
        return data;
    };

    const readCachedFictionalVehicleData = () => {
        try {
            return parseFictionalVehicleData(GM_getValue(fictionalVehicleCacheKey, ''));
        } catch (_) {
            return null;
        }
    };

    const refreshFictionalVehicleData = () => new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
            method: 'GET',
            url: fictionalVehicleCatalogUrl,
            headers: { 'Cache-Control': 'no-cache' },
            onload: async response => {
                try {
                    if (response.status < 200 || response.status >= 300) throw new Error('Catalog download failed');
                    const data = parseFictionalVehicleData(response.responseText);
                    await GM_setValue(fictionalVehicleCacheKey, response.responseText);
                    resolve(data);
                } catch (error) {
                    reject(error);
                }
            },
            onerror: () => reject(new Error('Catalog download failed')),
            ontimeout: () => reject(new Error('Catalog download timed out'))
        });
    });

    const loadFictionalVehicleData = () => {
        if (fictionalVehicleDataPromise) return fictionalVehicleDataPromise;
        const cachedData = readCachedFictionalVehicleData();
        // Use a valid cache immediately, then refresh it in the background.
        // On first use, wait for GitHub so no manual JSON import is needed.
        fictionalVehicleDataPromise = cachedData
            ? Promise.resolve(cachedData)
            : refreshFictionalVehicleData().catch(() => null);
        if (cachedData) refreshFictionalVehicleData().catch(() => {});
        return fictionalVehicleDataPromise;
    };

    const registerFictionalVehicleImport = () => {
        GM_registerMenuCommand('Refresh fictional makes from GitHub', async () => {
            try {
                await refreshFictionalVehicleData();
                window.location.reload();
            } catch (_) {
                window.alert('Could not download the fictional makes catalog from GitHub.');
            }
        });
    };
    const getFictionalVehicleFranchise = (data) => {
        if (!/\/vehicle\.php$/.test(window.location.pathname)) return null;
        const franchises = Object.values(data?.franchises || {});
        const vehicleId = Number(new URL(window.location.href).searchParams.get('id'));
        // Catalogs without game IDs apply only to explicitly listed vehicles,
        // including crossovers inside games already covered by another franchise.
        const specialMatches = franchises.filter(franchise => franchise.gameIds.length === 0 &&
            Object.values(franchise.vehicleIds).some(ids => ids.includes(vehicleId)));
        if (specialMatches.length) return specialMatches.length === 1 ? specialMatches[0] : null;
        // Use the vehicle's game cover, not links inside comments or other cards.
        const cover = document.querySelector('a[href*="game.php?"] img[src*="covers/"]');
        const gameLink = cover?.closest('a');
        if (!gameLink) {
            // A globally unique manual vehicle ID still identifies its franchise
            // when the page's game cover is absent or uses a different layout.
            const matches = franchises.filter(franchise =>
                Object.values(franchise.vehicleIds).some(ids => ids.includes(vehicleId)));
            return matches.length === 1 ? matches[0] : null;
        }
        const gameUrl = new URL(gameLink.getAttribute('href'), window.location.href);
        if (gameUrl.origin !== window.location.origin || !/\/game\.php$/.test(gameUrl.pathname)) return null;
        const gameId = Number(gameUrl.searchParams.get('id'));
        return franchises.find(franchise => franchise.gameIds.includes(gameId)) || null;
    };

    const readVehicleField = (labels) => {
        const label = findBoldUiLabel(labels);
        let text = '';
        if (label) {
            // Handles plain text and words already converted to clickable links.
            for (let node = label.nextSibling; node; node = node.nextSibling) {
                if (node.nodeName === 'BR' || node.nodeName === 'B') break;
                text += node.textContent;
            }
        }
        return text.replace(/\s+/g, ' ').trim();
    };

    const findFictionalMake = (data) => {
        const franchise = getFictionalVehicleFranchise(data);
        if (!franchise) return null;
        // Explicit vehicle assignments override ambiguous Surname/model names.
        const vehicleId = Number(new URL(window.location.href).searchParams.get('id'));
        const manual = Object.entries(franchise.vehicleIds).find(([, ids]) => ids.includes(vehicleId));
        if (manual) {
            const make = franchise.makes[manual[0]];
            return { name: manual[0], ...make, logo: new URL(make.logo, franchise.logoBaseUrl).href };
        }
        if (franchise.gameIds.length === 0) return null;
        const surname = readVehicleField(['Surname:', 'Surnom:']);
        const vehicleClass = normalizeUiLabel(readVehicleField(['Class:', 'Classe:']));
        let bestMatch = null;
        for (const [name, make] of Object.entries(franchise.makes)) {
            if (make.classes && !make.classes.some(value => normalizeUiLabel(value) === vehicleClass)) continue;
            for (const alias of (make.matchNames || [name, ...(make.aliases || [])])) {
                const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const match = new RegExp('(^|[^\\p{L}\\p{N}])(' + escaped + ')(?=$|[^\\p{L}\\p{N}])', 'iu').exec(surname);
                if (!match) continue;
                const index = match.index + match[1].length;
                // First brand wins: Albany Emperor must not select Emperor.
                // At the same position, prefer the full, longer brand name.
                if (!bestMatch || index < bestMatch.index ||
                    (index === bestMatch.index && alias.length > bestMatch.length)) {
                    bestMatch = { name, ...make, index, length: alias.length };
                }
            }
        }
        // Resolve each filename against its franchise folder.
        return bestMatch ? { ...bestMatch, logo: new URL(bestMatch.logo, franchise.logoBaseUrl).href } : null;
    };

    const appendFictionalMakeLogo = async (container) => {
        const data = await loadFictionalVehicleData();
        if (!data || !container.isConnected) return;
        const make = findFictionalMake(data);
        if (!make) return;
        container.setAttribute('data-igcd-has-fictional-logo', '');
        const logo = document.createElement('img');
        logo.setAttribute('data-igcd-fictional-logo', '');
        logo.alt = make.displayName || make.name;
        logo.title = make.displayName || make.name;
        logo.referrerPolicy = 'no-referrer';
        Object.assign(logo.style, {
            width: '120px',
            height: '80px',
            objectFit: 'contain',
            flexShrink: '0',
            marginLeft: 'auto',
            marginRight: '30px',
            visibility: 'hidden'
        });
        logo.onload = () => { logo.style.visibility = 'visible'; };
        logo.onerror = () => { logo.remove(); };
        logo.src = make.logo;
        container.appendChild(logo);
        if (window.matchMedia('(max-width: 600px)').matches) {
            const heading = container.closest('h5');
            const headingBox = heading?.parentElement;
            if (headingBox) headingBox.style.setProperty('padding-top', '4px', 'important');

            container.style.setProperty('display', 'grid', 'important');
            container.style.setProperty('grid-template-columns', '110px 110px', 'important');
            container.style.setProperty('justify-content', 'center', 'important');
            container.style.setProperty('align-items', 'center', 'important');
            container.style.setProperty('column-gap', '12px', 'important');
            container.style.setProperty('row-gap', '0', 'important');
            container.style.setProperty('padding', '0 6px 8px', 'important');

            const makeLogoLink = container.querySelector('[data-igcd-make-logo]');
            if (makeLogoLink) {
                Object.assign(makeLogoLink.style, { gridColumn: '1', gridRow: '1' });
                makeLogoLink.style.setProperty('width', '110px', 'important');
                makeLogoLink.style.setProperty('height', '82px', 'important');
                makeLogoLink.style.setProperty('margin', '0', 'important');
                const makeLogoImage = makeLogoLink.querySelector('img');
                if (makeLogoImage) {
                    makeLogoImage.style.setProperty('width', '100%', 'important');
                    makeLogoImage.style.setProperty('height', '100%', 'important');
                    makeLogoImage.style.setProperty('padding', '0', 'important');
                    makeLogoImage.style.setProperty('object-fit', 'contain', 'important');
                }
            }

            logo.style.setProperty('grid-column', '2', 'important');
            logo.style.setProperty('grid-row', '1', 'important');
            logo.style.setProperty('width', '110px', 'important');
            logo.style.setProperty('height', '82px', 'important');
            logo.style.setProperty('min-width', '110px', 'important');
            logo.style.setProperty('margin', '0', 'important');
            logo.style.setProperty('padding', '0', 'important');
            logo.style.setProperty('object-fit', 'contain', 'important');

            const titleText = container.querySelector('[data-igcd-vehicle-title-text]');
            if (titleText) {
                titleText.style.setProperty('grid-column', '1 / -1', 'important');
                titleText.style.setProperty('grid-row', '2', 'important');
                titleText.style.setProperty('align-items', 'center', 'important');
                titleText.style.setProperty('text-align', 'center', 'important');
            }
        }
    };

    // Process vehicle title
    const processVehicleTitle = async () => {
        if (!window.location.href.includes('vehicle.php')) return;

        const targetH5 = document.querySelector('h5');
        if(!targetH5) return;
        targetH5.setAttribute('data-igcd-vehicle-title-heading', '');
        const vehicleInfoCard = targetH5.closest('.card-custom');
        if (vehicleInfoCard) vehicleInfoCard.setAttribute('data-igcd-vehicle-info-card', '');

        let originalText = targetH5.textContent.replace(/\s+/g, ' ').trim().replace(/\bLand-Rover\b/g, "Land Rover");
        const yearMatch = originalText.match(/^(\d{4})\s+(.*)/);
        const year = yearMatch ? yearMatch[1] : '';
        const makeAndModel = yearMatch ? yearMatch[2] : originalText;
        const words = makeAndModel.split(' ');

        let foundMake = '';
        let foundModel = '';
        let makeLogoUrl = '';
        let logoHref = '';
        let textLinkUrl = '';
        let originCountryCode = null;

        // Identify origin country
        const originBoldElement = findBoldUiLabel(['Origin:', 'Origine:']);
        if(originBoldElement && originBoldElement.parentNode) {
            const flagImage = originBoldElement.parentNode.querySelector('img');
            if(flagImage && flagImage.src) {
                const codeMatch = flagImage.src.match(/drapeaux\/([A-Z]+)\.png/);
                originCountryCode = codeMatch ? codeMatch[1] : null;
            }
        }

        // Prefer the make explicitly identified by IGCD's original logo link.
        const originalMakeLink = targetH5.querySelector('a[href*="marque.php?"]');
        let linkedMake = '';
        if(originalMakeLink){
            try {
                const makeUrl = new URL(originalMakeLink.getAttribute('href'), window.location.href);
                const encodedMake = makeUrl.searchParams.get('id') || '';
                // Some IGCD links store accented letters as HTML entities.
                const decoder = document.createElement('textarea');
                decoder.innerHTML = encodedMake;
                const candidate = decoder.value.replace(/\s+/g, ' ').trim().replace(/\bLand-Rover\b/g, 'Land Rover');
                const key = candidate === 'Land Rover' ? 'Land-Rover' : candidate;
                if(Object.prototype.hasOwnProperty.call(makeIds, key) &&
                   (makeAndModel === candidate || makeAndModel.startsWith(candidate + ' '))) {
                    linkedMake = candidate;
                }
            } catch (_) {
                // Fall back to title matching when the original link is invalid.
            }
        }

        if(linkedMake){
            const key = linkedMake === 'Land Rover' ? 'Land-Rover' : linkedMake;
            const exception = exceptions(linkedMake, originCountryCode);
            foundMake = linkedMake;
            foundModel = makeAndModel.slice(linkedMake.length).trim();
            makeLogoUrl = exception.noLogo ? '' : exception.logoUrl || `${window.location.protocol}//${window.location.hostname}/logos/${makeIds[key]}.png`;
            logoHref = exception.linkUrl || originalMakeLink.href;
            textLinkUrl = exception.textLinkUrl;
        } else {
            // Prefer a known complete make over filenames containing model names
            let knownMake = '';
            for (const make in makeIds) {
                if(!Object.prototype.hasOwnProperty.call(makeIds, make)) continue;
                const name = make === 'Land-Rover' ? 'Land Rover' : make;
                if(name.length > knownMake.length &&
                   (makeAndModel === name || makeAndModel.startsWith(name + ' '))) {
                    knownMake = name;
                }
            }

            // Iterate backwards through the words to find the longest matching make
            for (let i = words.length; i > 0; i--) {
                const candidate = words.slice(0, i).join(' ');
                const exception = exceptions(candidate, originCountryCode);
                if(knownMake && candidate !== knownMake && !exception.logoUrl && !exception.noLogo) continue;

                // Devel is the make; ignore logos named after its models (e.g. Devel Sixteen)
                if(words[0] === 'Devel' && i > 1) continue;

                // First, check exceptions (special logos or makes without a logo)
                if (exception.logoUrl || exception.noLogo) {
                    foundMake = candidate;
                    makeLogoUrl = exception.logoUrl;
                    logoHref = exception.linkUrl;
                    textLinkUrl = exception.textLinkUrl;
                    foundModel = words.slice(i).join(' ');
                    break;
                }

                // Known IDs identify the make even when its logo file is absent
                const logoId = makeIds[candidate === 'Land Rover' ? 'Land-Rover' : candidate];
                if(logoId !== undefined) {
                    foundMake = candidate;
                    foundModel = words.slice(i).join(' ');
                    makeLogoUrl = `${window.location.protocol}//${window.location.hostname}/logos/${logoId}.png`;
                    logoHref = exception.linkUrl || `https://igcd.net/marque.php?id=${encodeURIComponent(candidate)}`;
                    if(!exception.linkUrl && originCountryCode) logoHref += `&pays=${originCountryCode}`;
                    textLinkUrl = exception.textLinkUrl;
                    break;
                }

                // If no special logo, try normal checkImage
                let logoUrlCheck = await checkImage(candidate, originCountryCode);
                if (logoUrlCheck) {
                    foundMake = candidate;
                    makeLogoUrl = logoUrlCheck;
                    logoHref = `https://igcd.net/marque.php?id=${encodeURIComponent(candidate)}`;
                    if (originCountryCode) logoHref += `&pays=${originCountryCode}`;
                    foundModel = words.slice(i).join(' ');
                    break;
                }
            }

        }

        // Container for the logo and the title text
        const container = document.createElement('div');
        container.setAttribute('data-igcd-vehicle-title', '');
        Object.assign(container.style, {
            display:'flex',
            alignItems:'center',
            paddingLeft:'30px',
            gap:'30px'
        });

        // Container for the title text (year, make, model)
        const textContainer = document.createElement('div');
        textContainer.setAttribute('data-igcd-vehicle-title-text', '');
        Object.assign(textContainer.style, {
            display:'flex',
            flexDirection:'column',
            alignItems:'flex-start',
            lineHeight:'1.2'
        });

        // Add year
        if(year){
            const yearDiv = document.createElement('div');
            Object.assign(yearDiv.style, {
                fontSize:'0.6em',
                fontWeight:'bold'
            });
            yearDiv.textContent = year;
            textContainer.appendChild(yearDiv);
        }

        // Reserve the same space as a logo whenever no logo was found
        if(!makeLogoUrl){
            const logoPlaceholder = document.createElement(foundMake ? 'a' : 'div');
            if(foundMake){
                logoPlaceholder.href = logoHref || `https://igcd.net/marque.php?id=${encodeURIComponent(foundMake)}${originCountryCode ? `&pays=${originCountryCode}` : ''}`;
                logoPlaceholder.setAttribute('aria-label', foundMake);
                logoPlaceholder.title = foundMake;
            }
            Object.assign(logoPlaceholder.style, {
                width:'100px',
                height:'80px',
                flexShrink:'0'
            });
            container.appendChild(logoPlaceholder);
        }

        // Render recognized makes and models, including exceptions without a logo
        if(foundMake){
            if(makeLogoUrl){
                const logoLink = document.createElement('a');
                logoLink.href = logoHref;
                logoLink.setAttribute('data-igcd-make-logo', '');
                logoLink.setAttribute('aria-label', foundMake);
                logoLink.title = foundMake;
                Object.assign(logoLink.style, {
                    display:'block',
                    width:'100px',
                    height:'80px',
                    flexShrink:'0'
                });
                const logoImg = document.createElement('img');
                Object.assign(logoImg.style, {
                    width:'100px',
                    height:'80px',
                    objectFit:'contain'
                });
                // Keep the clickable space if the logo is missing or fails to load.
                logoImg.onerror = () => { logoImg.remove(); };
                logoImg.src = makeLogoUrl;
                logoLink.appendChild(logoImg);
                container.appendChild(logoLink);
            }

            // Use textLinkUrl from exceptions
            let makeLinkUrl = textLinkUrl
            ? textLinkUrl
            : `https://igcd.net/search.php?title=${normalizeForSearch(foundMake)}&type=vehicules`;
            textContainer.appendChild(createTitleLink(foundMake, makeLinkUrl));

            // Found make and model
            if(foundModel){
                const modelDiv = document.createElement('div');
                modelDiv.setAttribute('data-igcd-vehicle-model', '');
                let accumulated = '';
                foundModel.split(' ').forEach((word,index)=>{
                    const linkText = accumulated ? `${accumulated} ${word}`.trim() : word;
                    const link = createTitleLink(word, `https://igcd.net/search.php?title=${normalizeForSearch(linkText)}&type=vehicules`);
                    modelDiv.appendChild(link);
                    if(index < foundModel.split(' ').length-1){
                        accumulated += `${word} `;
                        modelDiv.appendChild(document.createTextNode(' '));
                    } else accumulated = linkText;
                });
                textContainer.appendChild(modelDiv);
            }
        } else {
            // No logo: word by word clickable
            const modelDiv = document.createElement('div');
            modelDiv.setAttribute('data-igcd-vehicle-model', '');
            let accumulated = '';
            makeAndModel.split(' ').forEach((word,index)=>{
                const linkText = accumulated ? `${accumulated} ${word}`.trim() : word;
                const link = createTitleLink(word, `https://igcd.net/search.php?title=${normalizeForSearch(linkText)}&type=vehicules`);
                modelDiv.appendChild(link);
                if(index < makeAndModel.split(' ').length-1){
                    accumulated += `${word} `;
                    modelDiv.appendChild(document.createTextNode(' '));
                } else accumulated = linkText;
            });
            textContainer.appendChild(modelDiv);
        }

        if (!document.getElementById('igcd-mobile-vehicle-title-style')) {
            const style = document.createElement('style');
            style.id = 'igcd-mobile-vehicle-title-style';
            style.textContent = `
                @media (max-width: 600px) {
                    [data-igcd-vehicle-info-card] {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    [data-igcd-vehicle-title-heading] {
                        margin-top: 0 !important;
                        margin-bottom: 0 !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] {
                        box-sizing: border-box !important;
                        display: grid !important;
                        grid-template-columns: 96px 96px !important;
                        justify-content: center !important;
                        align-items: center !important;
                        column-gap: 12px !important;
                        row-gap: 0 !important;
                        width: 100% !important;
                        padding: 0 6px 8px !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > [data-igcd-make-logo] {
                        grid-column: 1 !important;
                        grid-row: 1 !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > img[data-igcd-fictional-logo] {
                        grid-column: 2 !important;
                        grid-row: 1 !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > [data-igcd-make-logo],
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > img[data-igcd-fictional-logo] {
                        box-sizing: border-box !important;
                        width: 96px !important;
                        height: 72px !important;
                        min-width: 96px !important;
                        flex: none !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        object-fit: contain !important;
                        justify-self: center !important;
                    }
                    [data-igcd-make-logo] img {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        height: 100% !important;
                        padding: 0 !important;
                        object-fit: contain !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > img[data-igcd-fictional-logo] {
                        padding: 0 !important;
                    }
                    [data-igcd-vehicle-title][data-igcd-has-fictional-logo] > [data-igcd-vehicle-title-text] {
                        grid-column: 1 / -1 !important;
                        grid-row: 2 !important;
                        box-sizing: border-box !important;
                        width: 100% !important;
                        min-width: 0 !important;
                        align-items: center !important;
                        text-align: center !important;
                        overflow-wrap: anywhere !important;
                    }
                    [data-igcd-vehicle-model] {
                        white-space: nowrap !important;
                        font-size: 0.9em !important;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        container.appendChild(textContainer);
        appendFictionalMakeLogo(container);
        targetH5.innerHTML='';
        targetH5.appendChild(container);
    };

    // Make Surname, Chassis, and Extra info clickable
    const processClickableInfo = () => {
        if (!window.location.href.includes('vehicle.php')) return;

        const searchFields = [
            ['Surname:', 'Surnom:'],
            ['Chassis:', 'Châssis:'],
            ['Extra info:', 'Infos supplémentaires:']
        ];
        const linkStyleClickableInfo = {
            color:'inherit',
            fontFamily:'inherit',
            fontSize:'inherit',
            textDecoration:'none',
            cursor:'pointer'
        };
        const allBolds = document.querySelectorAll('b');

        searchFields.forEach(fieldLabels=>{
            allBolds.forEach(bold=>{
                if(uiLabelStartsWith(bold.textContent, fieldLabels)){
                    let nextSibling = bold.nextSibling;
                    if(nextSibling && nextSibling.nodeType===Node.TEXT_NODE && nextSibling.textContent.trim()){
                        const targetText = nextSibling.textContent.trim();
                        const parent = bold.parentNode;
                        let previous = bold;
                        let accumulated = '';
                        const words = targetText.split(' ');
                        const spaceNode = document.createTextNode(' ');
                        parent.insertBefore(spaceNode,nextSibling);
                        previous = spaceNode;

                        words.forEach((word,index)=>{
                            const linkText = accumulated ? `${accumulated} ${word}`.trim() : word;
                            const searchUrl = `https://igcd.net/search.php?title=${normalizeForSearch(linkText)}&type=vehicules`;
                            const link = document.createElement('a');
                            link.href = searchUrl;
                            link.textContent = word;
                            Object.assign(link.style,linkStyleClickableInfo);
                            parent.insertBefore(link,previous.nextSibling);
                            previous = link;
                            if(index<words.length-1){
                                accumulated += `${word} `;
                                const space = document.createTextNode(' ');
                                parent.insertBefore(space,previous.nextSibling);
                                previous = space;
                            } else accumulated = linkText;
                        });
                        if(nextSibling.parentNode) nextSibling.parentNode.removeChild(nextSibling);
                    }
                }
            });
        });
    };

    // Function to find and make the country clickable
    const findAndLogCountry = () => {
        if (!window.location.href.includes('vehicle.php')) return;

        const originBold = findBoldUiLabel(['Origin:', 'Origine:']);
        if(!originBold) return;
        let countryElem=null, countryCode=null, flagImage=null, nextNode=originBold.nextSibling;

        while(nextNode){
            if(nextNode.nodeType===Node.ELEMENT_NODE && nextNode.tagName==='IMG'){
                flagImage=nextNode;
                const codeMatch=flagImage.src.match(/drapeaux\/([A-Z]+)\.png/);
                if(codeMatch) countryCode=codeMatch[1];
                if(flagImage.nextSibling && flagImage.nextSibling.nodeType===Node.TEXT_NODE && flagImage.nextSibling.textContent.trim()){
                    countryElem=flagImage.nextSibling; break;
                }
            } else if(nextNode.nodeType===Node.TEXT_NODE && nextNode.textContent.trim()){
                countryElem=nextNode; break;
            }
            nextNode=nextNode.nextSibling;
        }

        if(countryElem && countryCode){
            const countryText = countryElem.textContent.trim();
            const linkUrl = `https://igcd.net/marques.php?pays=${countryCode}`;
            const link = document.createElement('a');
            link.href = linkUrl;
            link.textContent = countryText;
            Object.assign(link.style,{color:'inherit',fontFamily:'inherit',fontSize:'inherit',textDecoration:'none',cursor:'pointer'});

            // Insert space before the flag image
            const initialSpace = document.createTextNode(' ');
            originBold.parentNode.insertBefore(initialSpace,originBold.nextSibling);

            if(flagImage){
                originBold.parentNode.insertBefore(flagImage,initialSpace.nextSibling);
                const spaceAfter = document.createTextNode(' ');
                originBold.parentNode.insertBefore(spaceAfter,flagImage.nextSibling);
                originBold.parentNode.insertBefore(link,spaceAfter.nextSibling);
                originBold.parentNode.removeChild(countryElem);
            } else {
                originBold.parentNode.insertBefore(link,initialSpace.nextSibling);
                originBold.parentNode.removeChild(countryElem);
            }
        }
    };

    // Make Publisher and Developer clickable
    const processGameInfo = () => {
        if (!window.location.href.includes('game.php')) return;
        const gameFields = [
            ['Publisher:', 'Editeur:'],
            ['Developer:', 'Développeur:']
        ];
        const linkStyleClickableInfo = {
            color: 'inherit',
            fontFamily: 'inherit',
            fontSize: 'inherit',
            textDecoration: 'none',
            cursor: 'pointer'
        };
        const allBolds = document.querySelectorAll('b');

        gameFields.forEach(fieldLabels => {
            allBolds.forEach(bold => {
                if (uiLabelStartsWith(bold.textContent, fieldLabels)) {
                    let nextSibling = bold.nextSibling;
                    if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE && nextSibling.textContent.trim()) {
                        const targetText = nextSibling.textContent.trim();
                        const parent = bold.parentNode;
                        let previous = bold;
                        const words = targetText.split(' ');
                        let accumulated = '';

                        // Create a space node for separation
                        const spaceNode = document.createTextNode(' ');
                        parent.insertBefore(spaceNode, nextSibling);
                        previous = spaceNode;

                        words.forEach((word, index) => {
                            const searchTerm = word.replace(/,$/, '');
                            const linkText = accumulated ? `${accumulated} ${searchTerm}` : searchTerm;
                            const searchUrl = `https://igcd.net/search.php?title=${encodeURIComponent(linkText)}&type=jeux`;
                            const link = document.createElement('a');
                            link.href = searchUrl;
                            link.textContent = word;
                            Object.assign(link.style, linkStyleClickableInfo);
                            parent.insertBefore(link, previous.nextSibling);
                            previous = link;

                            // Reset the search phrase after each comma
                            accumulated = word.endsWith(',') ? '' : linkText;

                            if (index < words.length - 1) {
                                const space = document.createTextNode(' ');
                                parent.insertBefore(space, previous.nextSibling);
                                previous = space;
                            }
                        });
                        if (nextSibling.parentNode) {
                            nextSibling.parentNode.removeChild(nextSibling);
                        }
                    }
                }
            });
        });
    };

    // Add external links to game pages (MobyGames, Wikipedia, SteamDB, etc.)
    const addExternalGameLinks = () => {
        if (!window.location.href.includes('game.php')) return;
        if (document.querySelector('[data-igcd-game-links]')) return;

        let game = document.querySelector('.card-header h5')?.textContent.trim().replace(/\s*\(\d{4}\)/, '').trim();
        if(!game) return;

        let encoded = encodeURIComponent(game);

        // Get platforms text from the Platforms row
        let platformsText = '';
        const allBolds = document.querySelectorAll('b');
        for (let bold of allBolds) {
            if (uiLabelStartsWith(bold.textContent, ['Platforms:', 'Plateformes:'])) {
                let nextSibling = bold.nextSibling;
                if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE) {
                    platformsText = nextSibling.textContent.trim();
                } else if (nextSibling && nextSibling.nodeType === Node.ELEMENT_NODE) {
                    platformsText = nextSibling.textContent.trim();
                }
                break;
            }
        }

        // Always visible icons (MobyGames, Metacritic, Wikipedia, IGDB, HowLongToBeat)
        let icons = [
            {url: `https://www.mobygames.com/search/?q=${encoded}`, img: 'https://i.imgur.com/3FBWI6J.png', name: 'MobyGames'},
            {url: `https://www.metacritic.com/search/${encoded}/`, img: 'https://i.imgur.com/1q4mbTl.png', name: 'Metacritic'},
            {url: `https://en.wikipedia.org/w/index.php?search=${encoded}`, img: 'https://i.imgur.com/fpvrhzB.png', name: 'Wikipedia'},
            {url: `https://www.igdb.com/search?q=${encoded}`, img: 'https://i.imgur.com/Cqz8xq1.png', name: 'IGDB'},
            {url: `https://howlongtobeat.com/?q=${encoded}`, img: 'https://i.imgur.com/S0ct3ct.png', name: 'HowLongToBeat'}
        ];

        // Check platforms and add conditional icons
        if (platformsText) {
            // PC platform (exact word, not containing "PC" like Amstrad CPC)
            if (/\bPC\b/i.test(platformsText)) {
                icons.push(
                    {url: `https://www.pcgamingwiki.com/w/index.php?search=${encoded}`, img: 'https://i.imgur.com/Hg7gumt.png', name: 'PCGamingWiki'},
                    {url: `https://steamdb.info/search/?a=all&q=${encoded}`, img: 'https://i.imgur.com/qJ3cF7X.png', name: 'SteamDB'},
                    {url: `https://www.gog.com/en/games?query=${encoded}`, img: 'https://i.imgur.com/txZKl2u.png', name: 'GOG'},
                    {url: `https://store.epicgames.com/en-US/browse?q=${encoded}`, img: 'https://i.imgur.com/ls7Pr3m.png', name: 'Epic Games Store'}
                );
            } else if (/\bMac\b/i.test(platformsText)) {
                // Mac also gets PC stores
                icons.push(
                    {url: `https://www.pcgamingwiki.com/w/index.php?search=${encoded}`, img: 'https://i.imgur.com/Hg7gumt.png', name: 'PCGamingWiki'},
                    {url: `https://steamdb.info/search/?a=all&q=${encoded}`, img: 'https://i.imgur.com/qJ3cF7X.png', name: 'SteamDB'},
                    {url: `https://www.gog.com/en/games?query=${encoded}`, img: 'https://i.imgur.com/txZKl2u.png', name: 'GOG'},
                    {url: `https://store.epicgames.com/en-US/browse?q=${encoded}`, img: 'https://i.imgur.com/ls7Pr3m.png', name: 'Epic Games Store'}
                );
            }

            // PlayStation
            if (/PlayStation/i.test(platformsText)) {
                icons.push(
                    {url: `https://store.playstation.com/en-us/search/${encoded}`, img: 'https://i.imgur.com/gnzTt3Q.png', name: 'PlayStation Store'}
                );
            }

            // Xbox
            if (/Xbox/i.test(platformsText)) {
                icons.push(
                    {url: `https://www.xbox.com/en-US/Search/Results?q=${encoded}`, img: 'https://i.imgur.com/sxxMtRP.png', name: 'Xbox'}
                );
            }

            // Nintendo Switch (exact word)
            if (/\bSwitch\b/i.test(platformsText)) {
                icons.push(
                    {url: `https://www.nintendo.com/us/search/#q=${encoded}`, img: 'https://i.imgur.com/nxts7lc.png', name: 'Nintendo'}
                );
            }

            // Android / Mobile
            if (/Android|Mobile/i.test(platformsText)) {
                icons.push(
                    {url: `https://play.google.com/store/search?q=${encoded}&c=apps`, img: 'https://i.imgur.com/YBMcUjc.png', name: 'Google Play'}
                );
            }

            // iOS / Mobile
            if (/iOS|Mobile/i.test(platformsText)) {
                icons.push(
                    {url: `https://apps.apple.com/us/iphone/search?term=${encoded}`, img: 'https://i.imgur.com/hyyWVVf.png', name: 'App Store'}
                );
            }
        }

        // Remove duplicates
        const uniqueIcons = [];
        const seenUrls = new Set();
        for (const icon of icons) {
            if (!seenUrls.has(icon.url)) {
                seenUrls.add(icon.url);
                uniqueIcons.push(icon);
            }
        }

        let container = document.createElement('div');
        container.setAttribute('data-igcd-game-links', '');
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.alignItems = 'center';
        container.style.gap = '10px';
        container.style.marginTop = '10px';

        // If 6 or fewer icons, show in a single row
        if (uniqueIcons.length <= 6) {
            let singleRow = document.createElement('div');
            singleRow.style.display = 'flex';
            singleRow.style.gap = '10px';
            singleRow.style.justifyContent = 'center';

            uniqueIcons.forEach((icon) => {
                let link = document.createElement('a');
                link.href = icon.url;
                link.target = '_blank';
                link.title = icon.name;
                link.setAttribute('aria-label', icon.name);
                link.innerHTML = `<img src="${icon.img}" width="20" height="20" alt="${icon.name}">`;
                singleRow.appendChild(link);
            });

            container.appendChild(singleRow);
        } else {
            // Two rows for 6 or more icons
            let firstRow = document.createElement('div');
            firstRow.style.display = 'flex';
            firstRow.style.gap = '10px';
            firstRow.style.justifyContent = 'center';

            let secondRow = document.createElement('div');
            secondRow.style.display = 'flex';
            secondRow.style.gap = '10px';
            secondRow.style.justifyContent = 'center';

            let half = Math.ceil(uniqueIcons.length / 2);

            uniqueIcons.forEach((icon, index) => {
                let link = document.createElement('a');
                link.href = icon.url;
                link.target = '_blank';
                link.title = icon.name;
                link.setAttribute('aria-label', icon.name);
                link.innerHTML = `<img src="${icon.img}" width="20" height="20" alt="${icon.name}">`;

                if (index < half) {
                    firstRow.appendChild(link);
                } else {
                    secondRow.appendChild(link);
                }
            });

            container.appendChild(firstRow);
            container.appendChild(secondRow);
        }

        let targetCell = document.querySelector('.card-custom .text-center');
        if(targetCell) {
            targetCell.appendChild(container);
        } else {
            document.querySelector('.card-custom').after(container);
        }
    };

    // Find the DLC and add store links
    const processDlcLinks = () => {
        if (!window.location.href.includes('vehicle.php')) return;
        if (document.querySelector('[data-igcd-dlc-links]')) return;

        // Find the DLC by its classes and SVG icon
        const dlcBadge = document.querySelector('.badge.badge-info[title]');
        if (!dlcBadge) return;

        let dlcName = dlcBadge.getAttribute('title');
        if (!dlcName || dlcName.trim() === '') return;

        // Remove the word DLC if it is present
        dlcName = dlcName.replace(/^DLC\s+/i, '').replace(/\s+DLC$/i, '');

        let encoded = encodeURIComponent(dlcName);

        // Create container for DLC links
        let dlcContainer = document.createElement('span');
        dlcContainer.setAttribute('data-igcd-dlc-links', '');
        dlcContainer.style.display = 'inline-flex';
        dlcContainer.style.gap = '8px';
        dlcContainer.style.marginLeft = '5px';
        dlcContainer.style.marginRight = '5px';
        dlcContainer.style.alignItems = 'center';
        dlcContainer.style.verticalAlign = 'middle';

        let dlcIcons = [
            {url: `https://steamdb.info/search/?a=all&q=${encoded}`, img: 'https://i.imgur.com/qJ3cF7X.png', name: 'SteamDB'},
            {url: `https://store.playstation.com/en-us/search/${encoded}`, img: 'https://i.imgur.com/gnzTt3Q.png', name: 'PlayStation Store'},
            {url: `https://www.xbox.com/en-US/search/results/addons?q=${encoded}`, img: 'https://i.imgur.com/sxxMtRP.png', name: 'Xbox'}
        ];

        dlcIcons.forEach((icon) => {
            let link = document.createElement('a');
            link.href = icon.url;
            link.target = '_blank';
            link.style.display = 'inline-flex';
            link.style.alignItems = 'center';
            link.title = icon.name;
            link.setAttribute('aria-label', icon.name);
            link.innerHTML = `<img src="${icon.img}" width="20" height="20" alt="${icon.name}" style="vertical-align: middle;">`;
            dlcContainer.appendChild(link);
        });

        // Insert the container right after the DLC
        dlcBadge.insertAdjacentElement('afterend', dlcContainer);
    };

    // Fit game-page tabs and the repeated vehicle cards to mobile screens.
    const fixGamePageMobileLayout = () => {
        const isGamePage = window.location.pathname.includes('game.php');
        const isGamesListPage = window.location.pathname.includes('games.php');
        const isContributorGamesPage = window.location.pathname.includes('gameslistcontribu.php');
        const isContributionsPage = window.location.pathname.endsWith('/contrib.php');
        const isGameSearchPage = window.location.pathname.includes('search.php') &&
            new URLSearchParams(window.location.search).get('type') === 'jeux';
        const isCircuitsListPage = /\/circuits(?:l)?\.php$/.test(window.location.pathname);
        const isMakesByCountryPage = window.location.pathname.includes('marquespays.php');
        const isMakesListPage = window.location.pathname.includes('marques.php');
        const isNewPage = window.location.pathname.includes('new.php');
        const isMakePage = window.location.pathname.includes('marque.php');
        const isMakeModelPage = window.location.pathname.includes('marque2.php');
        const isUnknownPage = window.location.pathname.includes('unknown.php');
        if (!isGamePage && !isGamesListPage && !isContributorGamesPage && !isContributionsPage && !isGameSearchPage && !isCircuitsListPage && !isMakesByCountryPage && !isMakesListPage && !isNewPage && !isMakePage && !isMakeModelPage && !isUnknownPage) return;

        if (isGamePage) {
            const tabList = Array.from(document.querySelectorAll('ul')).find(list => {
                const controls = Array.from(list.querySelectorAll('a, button, [role="tab"]'))
                    .filter(control => control.closest('ul') === list);
                const labels = new Set(controls.map(control => normalizeUiLabel(control.textContent)));
                return ['vehicles', 'tracks/places', 'comments'].every(label => labels.has(label));
            });
            if (tabList) {
                const tabControls = Array.from(tabList.querySelectorAll('a, button, [role="tab"]'))
                    .filter(control => control.closest('ul') === tabList);
                const uniqueTabs = [...new Set(tabControls
                    .filter(control => ['vehicles', 'tracks/places', 'comments'].includes(normalizeUiLabel(control.textContent)))
                    .map(control => control.closest('li') || control))];
                const mobileTracksControl = tabControls.find(control => normalizeUiLabel(control.textContent) === 'tracks/places');
                tabList.setAttribute('data-igcd-mobile-tabs', '');
                uniqueTabs.forEach(item => item.setAttribute('data-igcd-mobile-tab', ''));
                if (mobileTracksControl && window.matchMedia('(max-width: 600px)').matches) {
                    const walker = document.createTreeWalker(mobileTracksControl, NodeFilter.SHOW_TEXT);
                    while (walker.nextNode()) {
                        walker.currentNode.textContent = walker.currentNode.textContent.replace(/tracks\s*\/\s*places/i, 'Tracks');
                    }
                }
            }
        }

        // Find the lowest parent whose direct children are individual vehicle cards.
        const vehicleLinks = isUnknownPage
            ? []
            : isMakePage
            ? Array.from(document.querySelectorAll('a[href*="vehicle.php?id="]'))
            : Array.from(document.querySelectorAll('a[href*="vehicle.php?id="] img'))
                .map(image => image.closest('a[href*="vehicle.php?id="]')).filter(Boolean);
        const linksWithin = element => isMakePage
            ? Array.from(element.querySelectorAll('a[href*="vehicle.php?id="]'))
            : Array.from(element.querySelectorAll('a[href*="vehicle.php?id="] img'))
                .map(image => image.closest('a[href*="vehicle.php?id="]')).filter(Boolean);
        const candidateParents = new Set();
        vehicleLinks.forEach(link => {
            for (let node = link.parentElement; node && node !== document.body; node = node.parentElement) {
                candidateParents.add(node);
            }
        });
        let cardGrid = null;
        let cardItems = [];
        candidateParents.forEach(parent => {
            const children = Array.from(parent.children).filter(child => linksWithin(child).length > 0);
            const idsPerChild = children.map(child => {
                const ids = new Set();
                linksWithin(child).forEach(link => {
                    try { ids.add(new URL(link.href, window.location.href).searchParams.get('id')); } catch (_) {}
                });
                return ids;
            });
            const items = children.filter((_, index) => idsPerChild[index].size === 1);
            const distinctIds = new Set(items.flatMap(item => {
                const ids = [];
                linksWithin(item).forEach(link => {
                    try { ids.push(new URL(link.href, window.location.href).searchParams.get('id')); } catch (_) {}
                });
                return ids;
            }));
            if (items.length >= 2 && distinctIds.size >= 2 && items.length > cardItems.length) {
                cardGrid = parent;
                cardItems = items;
            }
        });
        if (isMakePage) {
            // Make pages group listings in Bootstrap rows; use each row's vehicle columns directly.
            let bestMakeRow = null;
            let bestMakeItems = [];
            document.querySelectorAll('.row').forEach(row => {
                const items = Array.from(row.children).filter(child =>
                    child.querySelector('a[href*="vehicle.php?id="]')
                );
                const ids = new Set();
                items.forEach(item => item.querySelectorAll('a[href*="vehicle.php?id="]').forEach(link => {
                    try { ids.add(new URL(link.href, window.location.href).searchParams.get('id')); } catch (_) {}
                }));
                if (items.length >= 2 && ids.size >= 2 && items.length > bestMakeItems.length) {
                    bestMakeRow = row;
                    bestMakeItems = items;
                }
            });
            if (bestMakeRow) {
                cardGrid = bestMakeRow;
                cardItems = bestMakeItems;
            }
        }
        if (cardGrid) {
            cardGrid.setAttribute('data-igcd-mobile-vehicle-grid', '');
            cardItems.forEach(item => item.setAttribute('data-igcd-mobile-vehicle-card', ''));
        }

        if (isMakeModelPage) {
            // Model pages list vehicles in Bootstrap columns; tag those cards directly.
            let bestModelRow = null;
            let bestModelItems = [];
            document.querySelectorAll('.row').forEach(row => {
                const items = Array.from(row.children).filter(column =>
                    column.matches('[class*="col-"]') &&
                    column.querySelector('.card-custom2 a[href*="vehicle.php?id="]')
                );
                if (items.length > bestModelItems.length) {
                    bestModelRow = row;
                    bestModelItems = items;
                }
            });
            if (bestModelRow && bestModelItems.length >= 2) {
                bestModelRow.setAttribute('data-igcd-mobile-vehicle-grid', '');
                bestModelItems.forEach(item => item.setAttribute('data-igcd-mobile-vehicle-card', ''));
            }
        }

        if (isMakePage) {
            document.querySelectorAll('.row').forEach(row => {
                const modelColumns = Array.from(row.children).filter(column =>
                    column.matches('[class*="col-"]') && column.querySelector('.card-custom2 a[href*="marque2.php"]')
                );
                if (modelColumns.length < 2) return;
                row.setAttribute('data-igcd-mobile-make-grid', '');
                modelColumns.forEach(column => column.setAttribute('data-igcd-mobile-make-card', ''));
            });
        }
        if (isUnknownPage) {
            document.querySelectorAll('.row').forEach(row => {
                const unknownColumns = Array.from(row.children).filter(column =>
                    column.matches('[class*="col-"]') && column.querySelector('.card-custom2')
                );
                if (unknownColumns.length < 2) return;
                row.setAttribute('data-igcd-mobile-unknown-grid', '');
                unknownColumns.forEach(column => column.setAttribute('data-igcd-mobile-unknown-card', ''));
                if (window.matchMedia('(max-width: 600px)').matches) {
                    row.style.setProperty('display', 'grid', 'important');
                    row.style.setProperty('grid-template-columns', 'repeat(2, minmax(0, 1fr))', 'important');
                    row.style.setProperty('column-gap', '8px', 'important');
                    unknownColumns.forEach(column => {
                        column.style.setProperty('flex', 'none', 'important');
                        column.style.setProperty('width', '100%', 'important');
                        column.style.setProperty('max-width', '100%', 'important');
                        column.style.setProperty('box-sizing', 'border-box', 'important');
                        column.style.setProperty('padding-left', '0', 'important');
                        column.style.setProperty('padding-right', '0', 'important');
                    });
                }
            });
        }
        if (isGamesListPage || isContributorGamesPage || isContributionsPage || isGameSearchPage || isCircuitsListPage || isMakesByCountryPage || isMakesListPage || isNewPage) {
            document.querySelectorAll('.row').forEach(row => {
                const platformColumns = Array.from(row.children).filter(column =>
                    column.matches('[class*="col-"]') && (
                        column.querySelector('a img') ||
                        ((isContributorGamesPage || isGameSearchPage) && column.querySelector('a[href*="game.php?id="]'))
                    )
                );
                if (platformColumns.length < 2) return;
                row.setAttribute('data-igcd-mobile-platform-grid', '');
                platformColumns.forEach(column => {
                    column.setAttribute('data-igcd-mobile-platform-card', '');
                    if (isMakesListPage) column.setAttribute('data-igcd-mobile-make-list-card', '');
                });
            });
        }

        if (!document.getElementById('igcd-game-mobile-layout-style')) {
            const style = document.createElement('style');
            style.id = 'igcd-game-mobile-layout-style';
            style.textContent = `
                @media (max-width: 600px) {
                    [data-igcd-mobile-tabs] {
                        display: flex !important;
                        flex-flow: row nowrap !important;
                        width: 100% !important;
                    }
                    [data-igcd-mobile-tab] {
                        box-sizing: border-box !important;
                        flex: 1 1 0 !important;
                        width: 33.333% !important;
                        min-width: 0 !important;
                        margin: 0 !important;
                    }
                    [data-igcd-mobile-tab] > a,
                    [data-igcd-mobile-tab] > button,
                    [data-igcd-mobile-tab][role="tab"] {
                        box-sizing: border-box !important;
                        display: flex !important;
                        justify-content: center !important;
                        width: 100% !important;
                        min-width: 0 !important;
                        padding-left: 2px !important;
                        padding-right: 2px !important;
                        white-space: nowrap !important;
                        font-size: clamp(10px, 3.2vw, 14px) !important;
                    }
                    [data-igcd-mobile-vehicle-grid] {
                        display: grid !important;
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        gap: 4px !important;
                        width: 100% !important;
                    }
                    [data-igcd-mobile-vehicle-card] {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        min-width: 0 !important;
                        max-width: 100% !important;
                        margin: 0 !important;
                        padding-left: 2px !important;
                        padding-right: 2px !important;
                        flex: none !important;
                    }
                    [data-igcd-mobile-vehicle-card] img {
                        box-sizing: border-box !important;
                        max-width: 100% !important;
                        height: auto !important;
                    }
                    [data-igcd-mobile-make-grid] {
                        display: flex !important;
                        flex-flow: row wrap !important;
                        width: 100% !important;
                    }
                    [data-igcd-mobile-make-card] {
                        box-sizing: border-box !important;
                        flex: 0 0 50% !important;
                        width: 50% !important;
                        max-width: 50% !important;
                        padding-left: 4px !important;
                        padding-right: 4px !important;
                    }
                    [data-igcd-mobile-make-card] .card-custom2 {
                        width: 100% !important;
                        max-width: 100% !important;
                    }
                    [data-igcd-mobile-make-card] .card-custom2 img {
                        max-width: 100% !important;
                        height: auto !important;
                    }
                    [data-igcd-mobile-unknown-grid] {
                        display: grid !important;
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        column-gap: 8px !important;
                        width: 100% !important;
                    }
                    [data-igcd-mobile-unknown-card] {
                        box-sizing: border-box !important;
                        flex: none !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                    [data-igcd-mobile-unknown-card] .card-custom2 {
                        width: 100% !important;
                        max-width: 100% !important;
                    }
                    [data-igcd-mobile-platform-grid] {
                        display: grid !important;
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        gap: 8px !important;
                        width: 100% !important;
                    }
                    [data-igcd-mobile-platform-grid] > :not([data-igcd-mobile-platform-card]) {
                        grid-column: 1 / -1 !important;
                    }
                    [data-igcd-mobile-platform-card] {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        min-width: 0 !important;
                        margin: 0 !important;
                        padding-left: 4px !important;
                        padding-right: 4px !important;
                        flex: none !important;
                    }
                    [data-igcd-mobile-platform-card] img {
                        box-sizing: border-box !important;
                        max-width: 100% !important;
                        height: auto !important;
                    }
                    [data-igcd-mobile-make-list-card] img {
                        display: block !important;
                        width: auto !important;
                        height: auto !important;
                        max-width: 80px !important;
                        max-height: 60px !important;
                        object-fit: contain !important;
                        margin: 0 auto !important;
                    }
                    [data-igcd-mobile-make-list-card] .card,
                    [data-igcd-mobile-make-list-card] .card-custom2 {
                        height: auto !important;
                        min-height: 0 !important;
                        overflow: visible !important;
                    }
                }
            `;
            document.head.appendChild(style);
        }
    };

    // Keep comment columns proportional and stack the message below its metadata on mobile.
    const fixCommentsTableLayout = () => {
        const pagePath = window.location.pathname;
        const isYourCommentsPage = pagePath.includes('yourcomments.php');
        const isGameCommentsPage = pagePath.includes('game.php') &&
            new URLSearchParams(window.location.search).get('type') === 'commentaires';
        if (!pagePath.includes('vehicle.php') && !isYourCommentsPage && !isGameCommentsPage) return;

        const commentsTable = Array.from(document.querySelectorAll('table')).find(table => {
            const headers = table.rows[0]?.cells;
            return headers?.length >= 2 &&
                Array.from(headers).some(cell => uiLabelEquals(cell.textContent, ['Message'])) &&
                (isGameCommentsPage ||
                 Array.from(headers).some(cell => uiLabelEquals(cell.textContent, ['Author', 'Auteur'])) ||
                 Array.from(headers).some(cell => uiLabelEquals(cell.textContent, ['Related page', 'Page liée'])));
        });
        if (!commentsTable) return;

        const headerRow = commentsTable.rows[0];
        if (isYourCommentsPage) {
            commentsTable.closest('.card-custom')?.setAttribute('data-igcd-comments-page-card', '');
            commentsTable.closest('[class*="col-"]')?.setAttribute('data-igcd-comments-page-column', '');
            commentsTable.closest('.container')?.setAttribute('data-igcd-comments-page-container', '');
        }
        const headerCount = headerRow.cells.length;
        const messageIndex = Array.from(headerRow.cells).findIndex(cell => uiLabelEquals(cell.textContent, ['Message']));
        const columnWidths = headerCount === 3 ? ['10%', '10%', '80%'] : ['15%', '85%'];

        commentsTable.setAttribute('data-igcd-comments-table', '');
        if (isGameCommentsPage) commentsTable.setAttribute('data-igcd-game-comments', '');
        if (headerCount === 3) commentsTable.setAttribute('data-igcd-comments-three-columns', '');
        if (headerCount === 2) commentsTable.setAttribute('data-igcd-comments-two-columns', '');
        headerRow.setAttribute('data-igcd-comments-header', '');
        Array.from(commentsTable.rows).slice(1).forEach(row => {
            row.setAttribute('data-igcd-comments-row', '');
            if (row.cells[messageIndex]) {
                row.cells[messageIndex].setAttribute('data-igcd-message-label', headerRow.cells[messageIndex].textContent.trim());
            }
        });

        if (!document.getElementById('igcd-comments-mobile-layout')) {
            const style = document.createElement('style');
            style.id = 'igcd-comments-mobile-layout';
            style.textContent = `
                @media (max-width: 600px) {
                    [data-igcd-comments-page-container] {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        padding-left: 6px !important;
                        padding-right: 6px !important;
                    }
                    [data-igcd-comments-page-column],
                    [data-igcd-comments-page-card] {
                        box-sizing: border-box !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    table[data-igcd-comments-table] {
                        display: block !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        table-layout: auto !important;
                    }
                    table[data-igcd-comments-table] tbody {
                        display: block !important;
                        width: 100% !important;
                    }
                    table[data-igcd-comments-table] tr[data-igcd-comments-header] {
                        display: none !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] {
                        display: grid !important;
                        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
                        grid-auto-rows: max-content !important;
                        align-items: start !important;
                        align-content: start !important;
                        width: 100% !important;
                        margin: 0 0 12px !important;
                        border: 1px solid rgba(255, 255, 255, 0.22) !important;
                        border-radius: 5px !important;
                        overflow: hidden !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td {
                        display: block !important;
                        box-sizing: border-box;
                        width: auto !important;
                        min-width: 0 !important;
                        max-width: none !important;
                        height: auto !important;
                        border: 0 !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(-n+2) {
                        align-self: start !important;
                        min-height: 0 !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] {
                        box-shadow: none !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td {
                        background-color: inherit !important;
                        background-image: none !important;
                        box-shadow: none !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:first-child * {
                        background-color: transparent !important;
                        box-shadow: none !important;
                        border-color: transparent !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(2) > .card.card-custom2 {
                        background: transparent !important;
                        border: 0 !important;
                        box-shadow: none !important;
                        padding: 0 !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(-n+2) div,
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(-n+2) .h-100,
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(-n+2) .card,
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(-n+2) .card-custom {
                        height: auto !important;
                        min-height: 0 !important;
                    }
                    table[data-igcd-comments-three-columns] tr[data-igcd-comments-row] > td:nth-child(3) {
                        grid-column: 1 / -1;
                        width: 100% !important;
                    }
                    table[data-igcd-comments-three-columns] td[data-igcd-message-label]::before {
                        content: attr(data-igcd-message-label);
                        display: block;
                        padding: 8px 10px;
                        margin-bottom: 8px;
                        font-weight: bold;
                        border-bottom: 1px solid rgba(255, 255, 255, 0.22);
                    }
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] {
                        display: grid !important;
                        grid-template-columns: minmax(0, 1fr) !important;
                        grid-auto-rows: max-content !important;
                        align-items: start !important;
                        align-content: start !important;
                        width: 100% !important;
                        margin: 0 0 12px !important;
                        border: 1px solid rgba(255, 255, 255, 0.22) !important;
                        border-radius: 5px !important;
                        overflow: hidden !important;
                    }
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td {
                        display: block !important;
                        grid-column: 1 / -1 !important;
                        box-sizing: border-box !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        height: auto !important;
                        border: 0 !important;
                        background-color: inherit !important;
                        background-image: none !important;
                        box-shadow: none !important;
                    }
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child {
                        align-self: start !important;
                        min-height: 0 !important;
                    }
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child div,
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child .h-100,
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child .card,
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child .card-custom {
                        height: auto !important;
                        min-height: 0 !important;
                    }
                    table[data-igcd-comments-two-columns] td[data-igcd-message-label]::before {
                        content: attr(data-igcd-message-label);
                        display: block;
                        padding: 8px 10px;
                        margin-bottom: 8px;
                        font-weight: bold;
                        border-bottom: 1px solid rgba(255, 255, 255, 0.22);
                    }
                    table[data-igcd-comments-two-columns] tr[data-igcd-comments-row] > td:first-child .card.card-custom2 {
                        background: transparent !important;
                        border: 0 !important;
                        box-shadow: none !important;
                        padding: 0 !important;
                    }
                }
                @media (min-width: 601px) and (max-width: 1400px) {
                    table[data-igcd-comments-three-columns] th:nth-child(1),
                    table[data-igcd-comments-three-columns] td:nth-child(1) {
                        box-sizing: border-box !important;
                        width: 19% !important;
                        max-width: 19% !important;
                    }
                    table[data-igcd-comments-three-columns] th:nth-child(2),
                    table[data-igcd-comments-three-columns] td:nth-child(2) {
                        box-sizing: border-box !important;
                        width: 16% !important;
                        max-width: 16% !important;
                    }
                    table[data-igcd-comments-three-columns] th:nth-child(3),
                    table[data-igcd-comments-three-columns] td:nth-child(3) {
                        box-sizing: border-box !important;
                        width: 65% !important;
                        max-width: 65% !important;
                    }
                }
            `;
            document.head.appendChild(style);
        }

        Object.assign(commentsTable.style, {
            width: '100%',
            maxWidth: '100%',
            tableLayout: 'fixed'
        });

        Array.from(commentsTable.rows).forEach(row => {
            Array.from(row.cells).forEach((cell, index) => {
                Object.assign(cell.style, {
                    width: columnWidths[index] || `${100 / headerCount}%`,
                    maxWidth: '100%',
                    overflowWrap: 'anywhere',
                    wordBreak: 'break-word',
                    whiteSpace: 'normal',
                    verticalAlign: 'top'
                });
                cell.querySelectorAll('*').forEach(child => {
                    if (child.tagName === 'IMG') return;
                    child.style.maxWidth = '100%';
                    child.style.overflowWrap = 'anywhere';
                    child.style.whiteSpace = 'normal';
                });
                if (uiLabelEquals(headerRow.cells[index]?.textContent || '', ['Message'])) {
                    cell.querySelectorAll('img').forEach(image => {
                        Object.assign(image.style, {
                            maxWidth: '100%',
                            height: 'auto'
                        });
                    });
                }
            });
        });
    };
    // Make vehicle picture contributors clickable
    const processVehicleContributors = () => {
        if (!window.location.href.includes('vehicle.php')) return;

        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const contributorNodes = [];
        while (walker.nextNode()) {
            if (/^\s*(?:Contributor|Contributeur):\s*\S/i.test(walker.currentNode.textContent)) {
                contributorNodes.push(walker.currentNode);
            }
        }

        contributorNodes.forEach(node => {
            const match = node.textContent.match(/^(\s*(?:Contributor|Contributeur):\s*)(.+?)(\s*)$/i);
            if (!match) return;

            const link = document.createElement('a');
            link.href = `https://igcd.net/gameslistcontribu.php?id=${encodeURIComponent(match[2])}`;
            link.textContent = match[2];
            Object.assign(link.style, {
                color: 'inherit',
                fontFamily: 'inherit',
                fontSize: 'inherit',
                textDecoration: 'none',
                cursor: 'pointer'
            });

            const fragment = document.createDocumentFragment();
            fragment.appendChild(document.createTextNode(match[1]));
            fragment.appendChild(link);
            if (match[3]) fragment.appendChild(document.createTextNode(match[3]));
            node.parentNode.replaceChild(fragment, node);
        });
    };
    // Make contributors clickable
    const processContributors = () => {
        if (!window.location.href.includes('game.php')) return;

        // Find the Contributors element
        const allBolds = document.querySelectorAll('b');
        const contributorLabels = [
            'Contributors (assigned)', 'Contributors (page completed)', 'Contributors (in progress)',
            'Contributeurs (assigné(s))', 'Contributeurs (page complète)', 'Contributeurs (en cours de progression)'
        ];
        const contributorsBold = Array.from(allBolds).find(bold => uiLabelStartsWith(bold.textContent, contributorLabels));

        if (!contributorsBold) return;

        // Get the next sibling (text node with the names)
        let nextSibling = contributorsBold.nextSibling;
        if (!nextSibling || nextSibling.nodeType !== Node.TEXT_NODE) return;

        let namesText = nextSibling.textContent.trim();
        if (!namesText || namesText === '') return;

        // These translated placeholders are not contributor usernames.
        if (uiLabelEquals(namesText, ['TBD', 'A déterminer'])) return;

        // Split names by commas and trim whitespace
        let names = namesText.split(',').map(name => name.trim()).filter(name => name !== '');
        if (names.length === 0) return;

        const parent = contributorsBold.parentNode;
        let previous = contributorsBold;

        // Insert a space after the bold text
        const spaceNode = document.createTextNode(' ');
        parent.insertBefore(spaceNode, nextSibling);
        previous = spaceNode;

        // Remove the original text node
        parent.removeChild(nextSibling);

        // Create clickable links for each name
        names.forEach((name, index) => {
            const searchUrl = `https://igcd.net/gameslistcontribu.php?id=${encodeURIComponent(name)}`;
            const link = document.createElement('a');
            link.href = searchUrl;
            link.textContent = name;
            Object.assign(link.style, {
                color: 'inherit',
                fontFamily: 'inherit',
                fontSize: 'inherit',
                textDecoration: 'none',
                cursor: 'pointer'
            });

            parent.insertBefore(link, previous.nextSibling);
            previous = link;

            // Add comma and space after the name (except for the last one)
            if (index < names.length - 1) {
                const commaSpace = document.createTextNode(', ');
                parent.insertBefore(commaSpace, previous.nextSibling);
                previous = commaSpace;
            }
        });
    };

    // Show the game name from the current page title on its cover.
    const addGameCoverTitle = () => {
        if (!window.location.href.includes('vehicle.php')) return;
        const gameMatch = document.title.match(/^IGCD\.net:\s+.*?\s+(?:in|dans|en)\s+(.+)$/i);
        if (!gameMatch) return;
        const gameName = gameMatch[1].trim();
        if (!gameName) return;
        document.querySelectorAll('a[href*="game.php?id="] img[src*="covers/"]').forEach(cover => {
            cover.title = gameName;
            cover.parentElement.title = gameName;
        });
    };

    // Execute all functions
    registerFictionalVehicleImport();
    processClickableInfo();
    processGameInfo();
    fixGamePageMobileLayout();
    addGameCoverTitle();
    processVehicleTitle().then(() => { findAndLogCountry(); });
    addExternalGameLinks();
    processDlcLinks();
    processContributors();
    processVehicleContributors();
    fixCommentsTableLayout();
})();
