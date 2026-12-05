var heroesByName = {};
var artifactsByName = {};
var eesByName = {};

const fs = require('fs');
const path = require('path');
const { app } = require('@electron/remote');

const upstreamDataUrl = 'https://raw.githubusercontent.com/fribbels/Fribbels-Epic-7-Optimizer/main/data/cache/';
const syncTimeoutMs = 5000;

function isHeroData(hero) {
    const status = hero?.calculatedStatus;
    return Boolean(status?.lv50FiveStarFullyAwakened && status?.lv60SixStarFullyAwakened) &&
        Object.values(hero.skills || {}).every(skill =>
            !skill || (Array.isArray(skill.hitTypes) && Array.isArray(skill.options)));
}

function isArtifactData(artifact) {
    return Boolean(artifact?.stats);
}

function parseGameData(text, isEntryValid) {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data) ||
        !Object.keys(data).length || !Object.values(data).every(isEntryValid)) {
        throw new Error('Invalid game data');
    }
    return data;
}

async function readGameData(file, isEntryValid) {
    try {
        return parseGameData(await fs.promises.readFile(file, 'utf8'), isEntryValid);
    } catch (error) {
        if (error.code !== 'ENOENT') console.warn('Could not read game data from ' + file, error);
        return {};
    }
}

async function loadGameData(fileName, isEntryValid) {
    const cacheDirectory = path.join(app.getPath('userData'), 'game-data');
    const cacheFile = path.join(cacheDirectory, fileName);
    const bundledFile = path.join(Files.getDataPath(), 'cache', fileName);
    const [bundled, cached] = await Promise.all([
        readGameData(bundledFile, isEntryValid),
        readGameData(cacheFile, isEntryValid),
    ]);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), syncTimeoutMs);
    let latest;
    let text;
    try {
        const response = await fetch(upstreamDataUrl + fileName, {
            cache: 'no-cache',
            signal: controller.signal,
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        text = await response.text();
        latest = parseGameData(text, isEntryValid);
    } catch (error) {
        console.warn('Using local game data for ' + fileName, error);
        return { ...bundled, ...cached };
    } finally {
        clearTimeout(timeout);
    }

    try {
        await fs.promises.mkdir(cacheDirectory, { recursive: true });
        const temporaryFile = cacheFile + '.' + process.pid + '.tmp';
        await fs.promises.writeFile(temporaryFile, text);
        await fs.promises.rename(temporaryFile, cacheFile);
    } catch (error) {
        console.warn('Could not cache ' + fileName, error);
    }
    return { ...bundled, ...latest };
}

module.exports = {

    initialize: async () => {
        [heroesByName, artifactsByName] = await Promise.all([
            loadGameData('herodata.json', isHeroData),
            loadGameData('artifactdata.json', isArtifactData),
        ]);

        const baseStatsByName = {};
        Object.keys(heroesByName)
                .forEach(x => {
                    if (!heroesByName[x].skills) {
                        heroesByName[x].skills = {
      "S1": {
        "hitTypes": ["normal"],
        "targets": 0,
        "rate": 0,
        "pow": 0,
        "options": []
      },
      "S2": {
        "hitTypes": ["normal"],
        "targets": 0,
        "rate": 0,
        "pow": 0,
        "options": []
      },
      "S3": {
        "hitTypes": ["normal"],
        "targets": 0,
        "rate": 0,
        "pow": 0,
        "options": []
      }
    }
                    }


                    var s = heroesByName[x].skills;
                    for (var skill of ["S1", "S2", "S3"]) {
                        var skillData = s[skill];

                        if (skillData) {
                            for (var z of skillData.hitTypes) {
                                if (!skillData.options.find(y => y.name.includes(z))) {
                                    skillData.options.push({
                                        name: skill + " " + z,
                                        rate: skillData.rate,
                                        note: skillData.note,
                                        pow: skillData.pow,
                                        targets: skillData.targets,
                                        selfHpScaling: skillData.selfHpScaling,
                                        selfAtkScaling: skillData.selfAtkScaling,
                                        selfDefScaling: skillData.selfDefScaling,
                                        selfSpdScaling: skillData.selfSpdScaling,
                                        increasedValue: skillData.increasedValue,
                                        extraSelfHpScaling: skillData.extraSelfHpScaling,
                                        extraSelfDefScaling: skillData.extraSelfDefScaling,
                                        extraSelfAtkScaling: skillData.extraSelfAtkScaling,
                                        cdmgIncrease: skillData.cdmgIncrease,
                                        penetration: skillData.penetration,
                                    });
                                }
                            }
                        }

                        if (!skillData) {
                            s[skill] = {}
                        }

                        if (!s[skill].options || s[skill].options.length == 0) {
                            s[skill].options = [];
                            s[skill].options.push({
                                name: skill + " n/a",
                                targets: 0,
                                rate: 0,
                                pow: 0,
                            })
                        }
                    }

                    const baseStats = module.exports.getBaseStatsByName(x);
                    baseStatsByName[x] = baseStats;
                });

        await Api.setArtifacts(artifactsByName);
        await Api.setBaseStats(baseStatsByName);
    },

    getAllHeroData: () => {
        return heroesByName;
    },

    getHeroExtraInfo: (name) => {
        const heroInfo = heroesByName[name];
        return heroInfo;
    },

    getAllArtifactData: () => {
        return artifactsByName;
    },

    getArtifactByName: (name) => {
        return artifactsByName[name]
    },

    getAllEeData: () => {
        return eesByName;
    },

    getEeByName: (name) => {
        return eesByName[name]
    },

    getBaseStatsByName: (name) => {
        function baseToStatObj(stats) {
            return {
                atk: stats.atk,
                hp: stats.hp,
                def: stats.def,
                cr: Math.round(stats.chc * 100),
                cd: Math.round(stats.chd * 100),
                eff: Math.round(stats.eff * 100),
                res: Math.round(stats.efr * 100),
                spd: stats.spd,
                dac: Math.round(stats.dac * 100),
                bonusStats: {
                    bonusMaxAtkPercent: stats.bonusMaxAtkPercent,
                    bonusMaxDefPercent: stats.bonusMaxDefPercent,
                    bonusMaxHpPercent: stats.bonusMaxHpPercent,
                    overrideAtk: stats.overrideAtk,
                    overrideHp: stats.overrideHp,
                    overrideDef: stats.overrideDef,
                    overrideAdditionalCr: Math.round(stats.overrideAdditionalCr * 100),
                    overrideAdditionalCd: Math.round(stats.overrideAdditionalCd * 100),
                    overrideAdditionalSpd: stats.overrideAdditionalSpd,
                    overrideAdditionalEff: Math.round(stats.overrideAdditionalEff * 100),
                    overrideAdditionalRes: Math.round(stats.overrideAdditionalRes * 100),
                }
            }
        }

        const status = heroesByName[name].calculatedStatus;
        return {
            lv50FiveStarFullyAwakened: baseToStatObj(status.lv50FiveStarFullyAwakened),
            lv60SixStarFullyAwakened: baseToStatObj(status.lv60SixStarFullyAwakened),
            skills: {
                S1: heroesByName[name].skills.S1.options,
                S2: heroesByName[name].skills.S2.options,
                S3: heroesByName[name].skills.S3.options
            }
        }
    },

    getBaseStatsByStars: (name, stars) => {
        const baseStats = module.exports.getBaseStatsByName(name);

        if (stars == 5) {
            return baseStats.lv50FiveStarFullyAwakened;
        }
        return baseStats.lv60SixStarFullyAwakened;
    },
}

function manualFetchData() {
    function httpGet(theUrl) {
        var xmlHttp = new XMLHttpRequest();
        xmlHttp.open( "GET", theUrl, false ); // false for synchronous request
        xmlHttp.send( null );
        return xmlHttp.responseText;
    }

    prefix = "https://api.epicsevendb.com/hero/"
    heroesById = {};
    heroesByName = {};

    basicData.forEach(x => heroesById[x._id] = x)

    Object.keys(heroesById).forEach(id => {
        data = httpGet(prefix + id)
        try {
            const results = JSON.parse(data);
            if (results.error)  {
                delete heroesById[id]
                return;
            }
            const fullData = results.results[0];
            const name = fullData.name;

            heroesByName[name] = fullData;
        } catch (e) {
            console.error(e);
            Notifier.error(i18next.t("Unable to load data from Epic7DB - ") + e);
        }
    })

    console.log(heroesByName);
}
