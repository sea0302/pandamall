/*
------------------------------------------
@Author: Leiyiyan
@Date: 2024-10-08 11:25:00
@Description: 龙湖天街小程序签到、抽奖
------------------------------------------
获取 Cookie：打开龙湖天街小程序，进入 我的 - 签到赚珑珠 - 任务赚奖励 - 马上签到。

图标：https://raw.githubusercontent.com/leiyiyan/resource/main/icons/lhtj.png

[Script]
http-request ^https?:\/\/gw2c\-hw\-open\.longfor\.com\/lmarketing\-task\-api\-mvc\-prod\/openapi\/task\/v1\/signature\/clock script-path=https://raw.githubusercontent.com/leiyiyan/resource/main/script/lhtj/lhtj.js, timeout=60, tag=龙湖天街获取Cookie

[MITM]
hostname = gw2c-hw-open.longfor.com

⚠️【免责声明】
------------------------------------------
1、此脚本仅用于学习研究，不保证其合法性、准确性、有效性，请根据情况自行判断，本人对此不承担任何保证责任。
2、由于此脚本仅用于学习研究，您必须在下载后 24 小时内将所有内容从您的计算机或手机或任何存储设备中完全删除，若违反规定引起任何事件本人对此均不负责。
3、请勿将此脚本用于任何商业或非法目的，若违反规定请自行对此负责。
4、此脚本涉及应用与本人无关，本人对因此引起的任何隐私泄漏或其他后果不承担任何责任。
5、本人对任何脚本引发的问题概不负责，包括但不限于由脚本错误引起的任何损失和损害。
6、如果任何单位或个人认为此脚本可能涉嫌侵犯其权利，应及时通知并提供身份证明，所有权证明，我们将在收到认证文件确认后删除此脚本。
7、所有直接或间接使用、查看此脚本的人均应该仔细阅读此声明。本人保留随时更改或补充此声明的权利。一旦您使用或复制了此脚本，即视为您已接受此免责声明。
*/
const $ = new Env("龙湖天街");
const ckName = "lhtj_data";
const userCookie = $.toObj($.isNode() ? process.env[ckName] : $.getdata(ckName)) || [];
//notify
const notify = $.isNode() ? require('./sendNotify') : '';
$.notifyMsg = []
//debug
$.is_debug = ($.isNode() ? process.env.IS_DEDUG : $.getdata('is_debug')) || 'false';
$.doFlag = { "true": "✅", "false": "⛔️" };
//------------------------------------------
const baseUrl = ""
const _headers = {}

//------------------------------------------
const LF_DEFAULT_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 27_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.80(0x18005030) NetType/WIFI Language/zh_CN miniProgram/wx50282644351869da";
const LF_TASK_BASE = "https://gw2c-hw-open.longfor.com/lmarketing-task-api-mvc-prod/openapi/task/v1";
const LF_TASK_API_KEY = "c06753f1-3e68-437d-b592-b94656ea5517";
const LF_DEFAULT_ACTIVITY_NO = "11111111111686241863606037740000";
const LF_RISK_CODES = { "801810": true, "801811": true, "801812": true, "8040012": true, "8040016": true };
const LF_REWARD_NAMES = { 10: "珑珠", 20: "成长值" };

function lfPick(obj, keys, fallback) {
    for (let i = 0; i < keys.length; i++) {
        const v = obj ? obj[keys[i]] : undefined;
        if (v !== undefined && v !== null && String(v).trim() !== "") return String(v).trim();
    }
    return fallback || "";
}

function lfCSTDate(ms) {
    const n = Number(ms);
    const d = new Date((isFinite(n) && n > 0 ? n : Date.now()) + 8 * 3600 * 1000);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function lfSameCSTDay(a, b) {
    const da = lfCSTDate(a), db = lfCSTDate(b);
    return da.year === db.year && da.month === db.month && da.day === db.day;
}

function lfUserToken(user) {
    return lfPick(user, ["token", "x-lf-usertoken"]);
}

function lfUserUA(user) {
    return lfPick(user, ["user-agent", "ua"], LF_DEFAULT_UA);
}

function lfActivityNo(user) {
    return lfPick(user, ["activity_no", "activityNo"], LF_DEFAULT_ACTIVITY_NO);
}

function lfCaptchaToken(user) {
    const raw = lfPick(user, ["x-lf-dxrisk-captcha-token"]);
    if (!raw || /^(undefined|null|false|0)$/i.test(raw)) return "";
    if (user && user.captchaAt && !lfSameCSTDay(user.captchaAt, Date.now())) return "";
    return raw;
}

function lfTaskHeaders(user, withCaptcha) {
    const token = lfUserToken(user);
    const headers = {
        "Accept": "application/json, text/plain, */*",
        "Content-Type": "application/json;charset=UTF-8",
        "Origin": lfPick(user, ["origin"], "https://longzhu.longfor.com"),
        "Referer": lfPick(user, ["referer"], "https://longzhu.longfor.com/"),
        "User-Agent": lfUserUA(user),
        "X-GAIA-API-KEY": LF_TASK_API_KEY,
        "X-LF-UserToken": token,
        "token": token,
        "X-LF-Bu-Code": lfPick(user, ["x-lf-bu-code"], "C20400"),
        "X-LF-Channel": lfPick(user, ["x-lf-channel"], "C2"),
        "X-LF-DXRisk-Source": lfPick(user, ["x-lf-dxrisk-source"], "5")
    };
    const risk = lfPick(user, ["x-lf-dxrisk-token"]);
    if (risk) headers["X-LF-DXRisk-Token"] = risk;
    if (withCaptcha) headers["X-LF-DXRisk-Captcha-Token"] = lfCaptchaToken(user) || "undefined";
    const cookie = lfPick(user, ["cookie"]);
    if (cookie) headers["Cookie"] = cookie;
    return headers;
}

function lfCode(res) {
    if (!res || typeof res !== "object") return "";
    const v = res.code !== undefined ? res.code : (res.error_code !== undefined ? res.error_code : res.errorCode);
    return v === undefined || v === null ? "" : String(v);
}

function lfMessage(res) {
    if (!res) return "";
    if (typeof res === "string") return res.slice(0, 200);
    return String(res.message || res.msg || res.error_msg || res.errorMsg || res.toast || "");
}

function lfErrorText(res) {
    const code = lfCode(res);
    const msg = lfMessage(res);
    if (code && msg) return "code=" + code + "，" + msg;
    if (code) return "code=" + code;
    return msg || "未知错误";
}

function lfIsAuthError(res) {
    return lfCode(res) === "801001" || /未登录|登录已过期|登录失效/.test(lfMessage(res));
}

function lfRiskHint(code) {
    if (code === "801810") return "活动太火爆了（账号可能被官方风控标记）：请在龙湖天街小程序「我的 - 消息中心 - 龙湖信箱」联系客服解除，或更换账号；脚本无法绕过官方风控";
    if (code === "8040012" || code === "8040016") return "需要完成滑块/人机验证：请打开龙湖天街小程序手动签到并按提示完成验证；若仍提示火爆，请在「龙湖信箱」联系客服解除";
    if (code === "801811" || code === "801812") return "触发官方风控验证：请在龙湖天街小程序手动签到页按提示完成验证，或联系客服解除";
    return "";
}

function lfParseRewards(raw) {
    const list = Array.isArray(raw) ? raw : (raw && typeof raw === "object" ? [raw] : []);
    const totals = {};
    list.forEach(item => {
        if (!item || typeof item !== "object") return;
        const typeRaw = item.reward_type !== undefined ? item.reward_type : (item.rewardType !== undefined ? item.rewardType : item.type);
        const numRaw = item.reward_num !== undefined ? item.reward_num : (item.rewardNum !== undefined ? item.rewardNum : item.num);
        const type = Number(typeRaw);
        const num = Number(numRaw);
        if (!isFinite(num) || num <= 0) return;
        const name = LF_REWARD_NAMES[type] || (isFinite(type) ? "奖励" + type : "奖励");
        totals[name] = (totals[name] || 0) + num;
    });
    const parts = Object.keys(totals).map(name => name + "+" + totals[name]);
    const total = Object.keys(totals).reduce((sum, name) => sum + totals[name], 0);
    return { totals: totals, text: parts.join("、"), total: total };
}

function lfCalendarState(res) {
    if (!res || typeof res !== "object" || lfCode(res) !== "0000" || !res.data || typeof res.data !== "object") return null;
    const data = res.data;
    const today = lfCSTDate(data.current_date_time);
    const list = Array.isArray(data.seven_days_signs) ? data.seven_days_signs : [];
    let found = false, status = null;
    for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!item || typeof item !== "object") continue;
        if (Number(item.sign_year) === today.year && Number(item.sign_month) === today.month && Number(item.sign_day) === today.day) {
            found = true;
            status = Number(item.sign_status);
            break;
        }
    }
    let signed = null;
    if (found && status === 20) signed = true;
    else if (found && status === 10) signed = false;
    return { signed: signed, found: found, status: status, today: today, rewards: lfParseRewards(data.day_received_rewards || data.day_received_reward) };
}

async function lfTaskPost(user, path, payload, withCaptcha) {
    const res = await Request({
        url: LF_TASK_BASE + path,
        headers: lfTaskHeaders(user, withCaptcha),
        type: "post",
        dataType: "json",
        resultType: "data",
        body: payload
    });
    if (res === undefined || res === null) throw new Error("网络请求失败或超时");
    return res;
}

const fetch = async (o) => {
    try {
        if (typeof o === 'string') o = { url: o };
        if (o?.url?.startsWith("/") || o?.url?.startsWith(":")) o.url = baseUrl + o.url
        const rawHeaders = o.headers || _headers || {};
        const headers = {};
        Object.keys(rawHeaders).forEach(k => {
            if (rawHeaders[k] !== undefined && rawHeaders[k] !== null) headers[k] = rawHeaders[k];
        });
        const res = await Request({ ...o, headers, url: o.url })
        debug(res, o?.url?.replace(/\/+$/, '').substring(o?.url?.lastIndexOf('/') + 1));
        if (/(登录已过期|用户未登录)/.test(String((res && res.message) || ""))) throw new Error(`用户需要去登录`);
        return res;
    } catch (e) {
        $.ckStatus = false;
        $.log(`⛔️ 请求发起失败！${e}`);
    }
}
async function main() {
    try {
        //check accounts
        if (!userCookie?.length) throw new Error("找不到可用的帐户");
        $.log(`⚙️ 发现 ${userCookie?.length ?? 0} 个帐户\n`);
        let index = 0;
        //doTask of userList
        for (let user of userCookie) {
            //init of user
            $.log(`🚀 开始任务`),
                $.notifyMsg = [],
                $.ckStatus = true,
                $.title = "",
                $.avatar = "";

            // 签到
            const signResult = await signin(user);
            if (signResult.message) DoubleLog(signResult.message);
            if ($.ckStatus) {
                // 抽奖签到
                await lotterySignin(user)
                // 抽奖
                await lotteryClock(user)
                //查询用户信息
                const userInfo = (await getUserInfo(user)) || {};
                const { nick_name, growth_value, level, head_portrait } = userInfo;
                //查询珑珠
                const balanceInfo = (await getBalance(user)) || {};
                const { balance } = balanceInfo;
                $.avatar = head_portrait;
                if (signResult.already) {
                    $.title = "今日已签到";
                } else if (signResult.rewardText) {
                    $.title = `本次运行共获得${signResult.rewardText}`;
                } else if (signResult.ok) {
                    $.title = signResult.pending ? "签到结果待确认" : "签到成功";
                } else {
                    $.title = "签到未成功";
                }
                DoubleLog(`当前用户:${nick_name}\n成长值: ${growth_value}  等级: V${level}  珑珠: ${balance}`)
            } else {
                $.title = $.title || "登录凭证已失效";
                DoubleLog(`⛔️ 「${user.userName ?? `账号${index}`}」check ck error!`)
            }
            //notify
            await sendMsg($.notifyMsg.join("\n"));
        }
    } catch (e) {
        throw e
    }
}

//签到
async function signin(user) {
    const result = { ok: false, already: false, pending: false, rewardText: "", rewardNum: 0, message: "" };
    try {
        const activityNo = lfActivityNo(user);
        let beforeRes;
        try {
            beforeRes = await lfTaskPost(user, "/signature/page-info", { activity_no: activityNo }, false);
        } catch (e) {
            result.message = `⛔️ 每日签到: 签到状态查询失败（${e?.message || e}）`;
            return result;
        }
        const beforeCode = lfCode(beforeRes);
        if (beforeCode !== "0000") {
            if (lfIsAuthError(beforeRes)) {
                $.ckStatus = false;
                result.message = `⛔️ 每日签到: 登录凭证已失效（${lfErrorText(beforeRes)}），请重新打开龙湖天街小程序签到页获取`;
            } else if (LF_RISK_CODES[beforeCode]) {
                result.message = `⛔️ 每日签到: ${lfRiskHint(beforeCode) || "状态查询触发风控"}（${lfErrorText(beforeRes)}）`;
            } else {
                result.message = `⛔️ 每日签到: 签到状态查询失败（${lfErrorText(beforeRes)}）`;
            }
            return result;
        }
        const before = lfCalendarState(beforeRes);
        if (before && before.signed === true) {
            result.ok = true;
            result.already = true;
            result.rewardText = before.rewards.text;
            result.rewardNum = before.rewards.total;
            result.message = "⛔️ 每日签到: 今日已签到（服务端日历确认）" + (before.rewards.text ? "，今日奖励：" + before.rewards.text : "");
            return result;
        }

        let clockRes;
        try {
            clockRes = await lfTaskPost(user, "/signature/clock", { activity_no: activityNo }, true);
        } catch (e) {
            result.message = `⛔️ 每日签到: 签到请求失败（${e?.message || e}），结果未知，请稍后在龙湖天街小程序确认`;
            return result;
        }
        const clockCode = lfCode(clockRes);
        $.log(`每日签到接口返回: ${lfErrorText(clockRes)}`);

        let after = null;
        try {
            const afterRes = await lfTaskPost(user, "/signature/page-info", { activity_no: activityNo }, false);
            after = lfCalendarState(afterRes);
        } catch (e) {
            $.log(`签到日历复核失败: ${e?.message || e}`);
        }
        const clockRewards = lfParseRewards(clockRes && clockRes.data && (clockRes.data.reward_info || clockRes.data.rewardInfo));
        const afterRewards = after ? after.rewards : { text: "", total: 0 };

        if (after && after.signed === true) {
            const rewards = clockRewards.text ? clockRewards : afterRewards;
            result.ok = true;
            result.rewardText = rewards.text;
            result.rewardNum = rewards.total;
            result.message = `✅ 每日签到: 成功（${clockCode === "0000" ? "接口与" : ""}服务端日历确认）` + (rewards.text ? `，获得${rewards.text}` : "，奖励明细未返回");
            return result;
        }

        if (clockCode === "0000") {
            if (after && after.signed === false) {
                result.message = "⚠️ 每日签到: 接口返回成功，但服务端日历仍显示未签到，签到未生效（可能触发风控或需要验证）";
            } else {
                result.ok = true;
                result.pending = true;
                result.rewardText = clockRewards.text;
                result.rewardNum = clockRewards.total;
                result.message = `⚠️ 每日签到: 接口返回成功，但服务端日历未确认${clockRewards.text ? "（接口返回奖励：" + clockRewards.text + "）" : ""}，请稍后在龙湖天街小程序核实`;
            }
            return result;
        }

        if (lfIsAuthError(clockRes)) {
            $.ckStatus = false;
            result.message = `⛔️ 每日签到: 登录凭证已失效（${lfErrorText(clockRes)}），请重新打开龙湖天街小程序签到页获取`;
        } else if (LF_RISK_CODES[clockCode]) {
            result.message = `⛔️ 每日签到: ${lfRiskHint(clockCode) || "触发风控"}（${lfErrorText(clockRes)}）`;
        } else {
            result.message = `⛔️ 每日签到: 签到失败（${lfErrorText(clockRes)}）`;
        }
        return result;
    } catch (e) {
        result.message = `⛔️ 每日签到失败！${e?.message || e}`;
        return result;
    }
}
// 抽奖签到
async function lotterySignin(user) {
    try {
        const opts = {
            url: "https://gw2c-hw-open.longfor.com/lmarketing-task-api-mvc-prod/openapi/task/v1/lottery/sign",
            headers: {
                'cookie': user.cookie,
                'user-agent': lfUserUA(user),
                'x-lf-usertoken': user.token,
                'x-gaia-api-key': 'c06753f1-3e68-437d-b592-b94656ea5517',
                'x-lf-bu-code': user['x-lf-bu-code'],
                'x-lf-channel': user['x-lf-channel'],
                'origin': 'https://longzhu.longfor.com',
                'referer': 'https://longzhu.longfor.com/'
            },
            type: 'post',
            dataType: "json",
            body: {
                "task_id": "",
                "activity_no": "11111111111727686365925771280000"
            }
        }
        let res = await fetch(opts);
        $.log(`${$.doFlag[res?.code == '0000']} ${res?.code == '0000' ? '抽奖签到: 成功, 获得' + res?.data?.ticket_times + '次抽奖机会' : '抽奖签到: ' + res?.message}\n`);
    } catch (e) {
        $.log(`⛔️ 抽奖签到失败！${e}\n`)
    }
}
// 抽奖
async function lotteryClock(user) {
    try {
        const opts = {
            url: "https://gw2c-hw-open.longfor.com/lmarketing-task-api-mvc-prod/openapi/task/v1/lottery/luck",
            headers: {
                'cookie': user.cookie,
                'user-agent': lfUserUA(user),
                'x-lf-usertoken': user.token,
                'x-lf-dxrisk-token': user['x-lf-dxrisk-token'],
                'x-gaia-api-key': 'c06753f1-3e68-437d-b592-b94656ea5517',
                'x-lf-bu-code': user['x-lf-bu-code'],
                'x-lf-channel': user['x-lf-channel'],
                'origin': 'https://longzhu.longfor.com',
                'referer': 'https://longzhu.longfor.com/',
                'x-lf-dxrisk-source': user['x-lf-dxrisk-source']
            },
            type: 'post',
            dataType: "json",
            body: {
                "task_id": "",
                "time": getDateTime(),
                "activity_no": "11111111111727686365925771280000",
                "use_luck": 0
            }
        }
        let res = await fetch(opts);
        $.log(`${$.doFlag[res?.code == '0000']} ${res?.code == '0000' ? '抽奖成功, 获得' + res?.data?.desc : '抽奖: ' + res?.message}\n`);
    } catch (e) {
        $.log(`⛔️ 抽奖失败！${e}\n`)
    }
}
//查询用户信息
async function getUserInfo(user) {
    try {
        const opts = {
            url: "https://longzhu-api.longfor.com/lmember-member-open-api-prod/api/member/v1/mine-info",
            headers: {
                'User-Agent': lfUserUA(user),
                'Referer': 'https://servicewechat.com/wx50282644351869da/424/page-frame.html',
                'token': user.token,
                'X-Gaia-Api-Key': 'd1eb973c-64ec-4dbe-b23b-22c8117c4e8e'
            },
            type: 'post',
            dataType: "json",
            body: {
                "channel": user['x-lf-channel'],
                "bu_code": user['x-lf-bu-code'],
                "token": user.token
            }
        }
        let res = await fetch(opts);
        let growth_value = res?.data?.growth_value || 0;
        $.log(`🎉 ${res?.code == '0000' ? '您当前成长值: ' + growth_value : res?.message}\n`);
        return res?.data
    } catch (e) {
        $.log(`⛔️ 查询用户信息失败！${e}\n`)
    }
}
//查询珑珠
async function getBalance(user) {
    try {
        const opts = {
            url: "https://longzhu-api.longfor.com/lmember-member-open-api-prod/api/member/v1/balance",
            headers: {
                'User-Agent': lfUserUA(user),
                'Referer': 'https://servicewechat.com/wx50282644351869da/424/page-frame.html',
                'token': user.token,
                'X-Gaia-Api-Key': 'd1eb973c-64ec-4dbe-b23b-22c8117c4e8e'
            },
            type: 'post',
            dataType: "json",
            body: {
                "channel": user['x-lf-channel'],
                "bu_code": user['x-lf-bu-code'],
                "token": user.token
            }
        }
        let res = await fetch(opts);
        let balance = res?.data?.balance || 0;
        let expiring_lz = res?.data?.expiring_lz || 0;
        $.log(`🎉 ${res?.code == '0000' ? '您当前珑珠: ' + balance + ', 即将过期: ' + expiring_lz : res?.message}\n`);
        return res?.data
    } catch (e) {
        $.log(`⛔️ 查询用户珑珠失败！${e}\n`)
    }
}
//获取Cookie
async function getCookie() {
    try {
        if ($request && String($request.method || '').toUpperCase() === 'OPTIONS') return;

        const header = ObjectKeys2LowerCase(($request && $request.headers) || {});
        const token = String(header.token || header['x-lf-usertoken'] || '').trim();
        if (!token) throw new Error("获取登录凭证失败，token 为空");

        let activityNo = '';
        const reqBody = $request.body;
        if (reqBody && typeof reqBody === 'object') {
            activityNo = String(reqBody.activity_no || '').trim();
        } else if (typeof reqBody === 'string' && reqBody.indexOf('activity_no') >= 0) {
            try {
                const bodyObj = JSON.parse(reqBody);
                activityNo = String((bodyObj && bodyObj.activity_no) || '').trim();
            } catch (e) {}
        }
        const captchaRaw = String(header['x-lf-dxrisk-captcha-token'] || '').trim();
        const captcha = /^(undefined|null|false|0)$/i.test(captchaRaw) ? '' : captchaRaw;

        const index = userCookie.findIndex(e => e && (e.token === token || e['x-lf-usertoken'] === token));
        const oldData = index !== -1 ? userCookie[index] : {};
        const newData = Object.assign({}, oldData, {
            "userName": oldData.userName || '微信用户',
            "token": token,
            "x-lf-usertoken": String(header['x-lf-usertoken'] || token).trim(),
            "x-lf-dxrisk-token": String(header['x-lf-dxrisk-token'] || oldData['x-lf-dxrisk-token'] || '').trim(),
            "x-lf-dxrisk-source": String(header['x-lf-dxrisk-source'] || oldData['x-lf-dxrisk-source'] || '').trim(),
            "x-lf-bu-code": String(header['x-lf-bu-code'] || oldData['x-lf-bu-code'] || '').trim(),
            "x-lf-channel": String(header['x-lf-channel'] || oldData['x-lf-channel'] || '').trim(),
            "cookie": String(header.cookie || oldData.cookie || '').trim(),
            "user-agent": String(header['user-agent'] || oldData['user-agent'] || '').trim(),
            "origin": String(header.origin || oldData.origin || '').trim(),
            "referer": String(header.referer || oldData.referer || '').trim(),
            "activity_no": activityNo || oldData.activity_no || '',
            "updatedAt": Date.now()
        });
        if (captcha) {
            newData['x-lf-dxrisk-captcha-token'] = captcha;
            newData['captchaAt'] = Date.now();
        }
        index !== -1 ? userCookie[index] = newData : userCookie.push(newData);
        $.setjson(userCookie, ckName);
        $.msg($.name, `🎉获取Cookie成功!`, ``)
    } catch (e) {
        throw e;
    }
}


//主程序执行入口
!(async () => {
    try {
        if (typeof $request != "undefined") {
            await getCookie();
        } else {
            await main();
        }
    } catch (e) {
        throw e;
    }
})()
    .catch((e) => { $.logErr(e), $.msg($.name, `⛔️ script run error!`, e.message || e) })
    .finally(async () => {
        $.done({ ok: 1 });
    });
function getDateTime() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}
/** ---------------------------------固定不动区域----------------------------------------- */
//prettier-ignore
async function sendMsg(a) { a && ($.isNode() ? await notify.sendNotify($.name, a) : $.msg($.name, $.title || "", a, { "media-url": $.avatar })) }
function DoubleLog(o) { o && ($.log(`${o}`), $.notifyMsg.push(`${o}`)) };
function debug(g, e = "debug") { "true" === $.is_debug && ($.log(`\n-----------${e}------------\n`), $.log("string" == typeof g ? g : $.toStr(g) || `debug error => t=${g}`), $.log(`\n-----------${e}------------\n`)) }
//From xream's ObjectKeys2LowerCase
function ObjectKeys2LowerCase(obj) { return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k.toLowerCase(), v])) };
//From sliverkiss's Request
async function Request(t) { "string" == typeof t && (t = { url: t }); try { if (!t?.url) throw new Error("[发送请求] 缺少 url 参数"); let { url: o, type: e, headers: r = {}, body: s, params: a, dataType: n = "form", resultType: u = "data" } = t; const p = e ? e?.toLowerCase() : "body" in t ? "post" : "get", c = o.concat("post" === p ? "?" + $.queryStr(a) : ""), i = t.timeout ? $.isSurge() ? t.timeout / 1e3 : t.timeout : 1e4; "json" === n && (r["Content-Type"] = "application/json;charset=UTF-8"); const y = s && "form" == n ? $.queryStr(s) : $.toStr(s), l = { ...t, ...t?.opts ? t.opts : {}, url: c, headers: r, ..."post" === p && { body: y }, ..."get" === p && a && { params: a }, timeout: i }, m = $.http[p.toLowerCase()](l).then((t => "data" == u ? $.toObj(t.body) || t.body : $.toObj(t) || t)).catch((t => $.log(`❌请求发起失败！原因为：${t}`))); return Promise.race([new Promise(((t, o) => setTimeout((() => o("当前请求已超时")), i))), m]) } catch (t) { console.log(`❌请求发起失败！原因为：${t}`) } }
//From chavyleung's Env.js
function Env(t, e) { class s { constructor(t) { this.env = t } send(t, e = "GET") { t = "string" == typeof t ? { url: t } : t; let s = this.get; return "POST" === e && (s = this.post), new Promise(((e, r) => { s.call(this, t, ((t, s, a) => { t ? r(t) : e(s) })) })) } get(t) { return this.send.call(this.env, t) } post(t) { return this.send.call(this.env, t, "POST") } } return new class { constructor(t, e) { this.name = t, this.http = new s(this), this.data = null, this.dataFile = "box.dat", this.logs = [], this.isMute = !1, this.isNeedRewrite = !1, this.logSeparator = "\n", this.encoding = "utf-8", this.startTime = (new Date).getTime(), Object.assign(this, e), this.log("", `🔔${this.name}, 开始!`) } getEnv() { return "undefined" != typeof $environment && $environment["surge-version"] ? "Surge" : "undefined" != typeof $environment && $environment["stash-version"] ? "Stash" : "undefined" != typeof module && module.exports ? "Node.js" : "undefined" != typeof $task ? "Quantumult X" : "undefined" != typeof $loon ? "Loon" : "undefined" != typeof $rocket ? "Shadowrocket" : void 0 } isNode() { return "Node.js" === this.getEnv() } isQuanX() { return "Quantumult X" === this.getEnv() } isSurge() { return "Surge" === this.getEnv() } isLoon() { return "Loon" === this.getEnv() } isShadowrocket() { return "Shadowrocket" === this.getEnv() } isStash() { return "Stash" === this.getEnv() } toObj(t, e = null) { try { return JSON.parse(t) } catch { return e } } toStr(t, e = null) { try { return JSON.stringify(t) } catch { return e } } getjson(t, e) { let s = e; if (this.getdata(t)) try { s = JSON.parse(this.getdata(t)) } catch { } return s } setjson(t, e) { try { return this.setdata(JSON.stringify(t), e) } catch { return !1 } } getScript(t) { return new Promise((e => { this.get({ url: t }, ((t, s, r) => e(r))) })) } runScript(t, e) { return new Promise((s => { let r = this.getdata("@chavy_boxjs_userCfgs.httpapi"); r = r ? r.replace(/\n/g, "").trim() : r; let a = this.getdata("@chavy_boxjs_userCfgs.httpapi_timeout"); a = a ? 1 * a : 20, a = e && e.timeout ? e.timeout : a; const [i, o] = r.split("@"), n = { url: `http://${o}/v1/scripting/evaluate`, body: { script_text: t, mock_type: "cron", timeout: a }, headers: { "X-Key": i, Accept: "*/*" }, timeout: a }; this.post(n, ((t, e, r) => s(r))) })).catch((t => this.logErr(t))) } loaddata() { if (!this.isNode()) return {}; { this.fs = this.fs ? this.fs : require("fs"), this.path = this.path ? this.path : require("path"); const t = this.path.resolve(this.dataFile), e = this.path.resolve(process.cwd(), this.dataFile), s = this.fs.existsSync(t), r = !s && this.fs.existsSync(e); if (!s && !r) return {}; { const r = s ? t : e; try { return JSON.parse(this.fs.readFileSync(r)) } catch (t) { return {} } } } } writedata() { if (this.isNode()) { this.fs = this.fs ? this.fs : require("fs"), this.path = this.path ? this.path : require("path"); const t = this.path.resolve(this.dataFile), e = this.path.resolve(process.cwd(), this.dataFile), s = this.fs.existsSync(t), r = !s && this.fs.existsSync(e), a = JSON.stringify(this.data); s ? this.fs.writeFileSync(t, a) : r ? this.fs.writeFileSync(e, a) : this.fs.writeFileSync(t, a) } } lodash_get(t, e, s = void 0) { const r = e.replace(/\[(\d+)\]/g, ".$1").split("."); let a = t; for (const t of r) if (a = Object(a)[t], void 0 === a) return s; return a } lodash_set(t, e, s) { return Object(t) !== t || (Array.isArray(e) || (e = e.toString().match(/[^.[\]]+/g) || []), e.slice(0, -1).reduce(((t, s, r) => Object(t[s]) === t[s] ? t[s] : t[s] = Math.abs(e[r + 1]) >> 0 == +e[r + 1] ? [] : {}), t)[e[e.length - 1]] = s), t } getdata(t) { let e = this.getval(t); if (/^@/.test(t)) { const [, s, r] = /^@(.*?)\.(.*?)$/.exec(t), a = s ? this.getval(s) : ""; if (a) try { const t = JSON.parse(a); e = t ? this.lodash_get(t, r, "") : e } catch (t) { e = "" } } return e } setdata(t, e) { let s = !1; if (/^@/.test(e)) { const [, r, a] = /^@(.*?)\.(.*?)$/.exec(e), i = this.getval(r), o = r ? "null" === i ? null : i || "{}" : "{}"; try { const e = JSON.parse(o); this.lodash_set(e, a, t), s = this.setval(JSON.stringify(e), r) } catch (e) { const i = {}; this.lodash_set(i, a, t), s = this.setval(JSON.stringify(i), r) } } else s = this.setval(t, e); return s } getval(t) { switch (this.getEnv()) { case "Surge": case "Loon": case "Stash": case "Shadowrocket": return $persistentStore.read(t); case "Quantumult X": return $prefs.valueForKey(t); case "Node.js": return this.data = this.loaddata(), this.data[t]; default: return this.data && this.data[t] || null } } setval(t, e) { switch (this.getEnv()) { case "Surge": case "Loon": case "Stash": case "Shadowrocket": return $persistentStore.write(t, e); case "Quantumult X": return $prefs.setValueForKey(t, e); case "Node.js": return this.data = this.loaddata(), this.data[e] = t, this.writedata(), !0; default: return this.data && this.data[e] || null } } initGotEnv(t) { this.got = this.got ? this.got : require("got"), this.cktough = this.cktough ? this.cktough : require("tough-cookie"), this.ckjar = this.ckjar ? this.ckjar : new this.cktough.CookieJar, t && (t.headers = t.headers ? t.headers : {}, void 0 === t.headers.Cookie && void 0 === t.cookieJar && (t.cookieJar = this.ckjar)) } get(t, e = (() => { })) { switch (t.headers && (delete t.headers["Content-Type"], delete t.headers["Content-Length"], delete t.headers["content-type"], delete t.headers["content-length"]), t.params && (t.url += "?" + this.queryStr(t.params)), void 0 === t.followRedirect || t.followRedirect || ((this.isSurge() || this.isLoon()) && (t["auto-redirect"] = !1), this.isQuanX() && (t.opts ? t.opts.redirection = !1 : t.opts = { redirection: !1 })), this.getEnv()) { case "Surge": case "Loon": case "Stash": case "Shadowrocket": default: this.isSurge() && this.isNeedRewrite && (t.headers = t.headers || {}, Object.assign(t.headers, { "X-Surge-Skip-Scripting": !1 })), $httpClient.get(t, ((t, s, r) => { !t && s && (s.body = r, s.statusCode = s.status ? s.status : s.statusCode, s.status = s.statusCode), e(t, s, r) })); break; case "Quantumult X": this.isNeedRewrite && (t.opts = t.opts || {}, Object.assign(t.opts, { hints: !1 })), $task.fetch(t).then((t => { const { statusCode: s, statusCode: r, headers: a, body: i, bodyBytes: o } = t; e(null, { status: s, statusCode: r, headers: a, body: i, bodyBytes: o }, i, o) }), (t => e(t && t.error || "UndefinedError"))); break; case "Node.js": let s = require("iconv-lite"); this.initGotEnv(t), this.got(t).on("redirect", ((t, e) => { try { if (t.headers["set-cookie"]) { const s = t.headers["set-cookie"].map(this.cktough.Cookie.parse).toString(); s && this.ckjar.setCookieSync(s, null), e.cookieJar = this.ckjar } } catch (t) { this.logErr(t) } })).then((t => { const { statusCode: r, statusCode: a, headers: i, rawBody: o } = t, n = s.decode(o, this.encoding); e(null, { status: r, statusCode: a, headers: i, rawBody: o, body: n }, n) }), (t => { const { message: r, response: a } = t; e(r, a, a && s.decode(a.rawBody, this.encoding)) })) } } post(t, e = (() => { })) { const s = t.method ? t.method.toLocaleLowerCase() : "post"; switch (t.body && t.headers && !t.headers["Content-Type"] && !t.headers["content-type"] && (t.headers["content-type"] = "application/x-www-form-urlencoded"), t.headers && (delete t.headers["Content-Length"], delete t.headers["content-length"]), void 0 === t.followRedirect || t.followRedirect || ((this.isSurge() || this.isLoon()) && (t["auto-redirect"] = !1), this.isQuanX() && (t.opts ? t.opts.redirection = !1 : t.opts = { redirection: !1 })), this.getEnv()) { case "Surge": case "Loon": case "Stash": case "Shadowrocket": default: this.isSurge() && this.isNeedRewrite && (t.headers = t.headers || {}, Object.assign(t.headers, { "X-Surge-Skip-Scripting": !1 })), $httpClient[s](t, ((t, s, r) => { !t && s && (s.body = r, s.statusCode = s.status ? s.status : s.statusCode, s.status = s.statusCode), e(t, s, r) })); break; case "Quantumult X": t.method = s, this.isNeedRewrite && (t.opts = t.opts || {}, Object.assign(t.opts, { hints: !1 })), $task.fetch(t).then((t => { const { statusCode: s, statusCode: r, headers: a, body: i, bodyBytes: o } = t; e(null, { status: s, statusCode: r, headers: a, body: i, bodyBytes: o }, i, o) }), (t => e(t && t.error || "UndefinedError"))); break; case "Node.js": let r = require("iconv-lite"); this.initGotEnv(t); const { url: a, ...i } = t; this.got[s](a, i).then((t => { const { statusCode: s, statusCode: a, headers: i, rawBody: o } = t, n = r.decode(o, this.encoding); e(null, { status: s, statusCode: a, headers: i, rawBody: o, body: n }, n) }), (t => { const { message: s, response: a } = t; e(s, a, a && r.decode(a.rawBody, this.encoding)) })) } } time(t, e = null) { const s = e ? new Date(e) : new Date; let r = { "M+": s.getMonth() + 1, "d+": s.getDate(), "H+": s.getHours(), "m+": s.getMinutes(), "s+": s.getSeconds(), "q+": Math.floor((s.getMonth() + 3) / 3), S: s.getMilliseconds() }; /(y+)/.test(t) && (t = t.replace(RegExp.$1, (s.getFullYear() + "").substr(4 - RegExp.$1.length))); for (let e in r) new RegExp("(" + e + ")").test(t) && (t = t.replace(RegExp.$1, 1 == RegExp.$1.length ? r[e] : ("00" + r[e]).substr(("" + r[e]).length))); return t } queryStr(t) { let e = ""; for (const s in t) { let r = t[s]; null != r && "" !== r && ("object" == typeof r && (r = JSON.stringify(r)), e += `${s}=${r}&`) } return e = e.substring(0, e.length - 1), e } msg(e = t, s = "", r = "", a) { const i = t => { switch (typeof t) { case void 0: return t; case "string": switch (this.getEnv()) { case "Surge": case "Stash": default: return { url: t }; case "Loon": case "Shadowrocket": return t; case "Quantumult X": return { "open-url": t }; case "Node.js": return }case "object": switch (this.getEnv()) { case "Surge": case "Stash": case "Shadowrocket": default: return { url: t.url || t.openUrl || t["open-url"] }; case "Loon": return { openUrl: t.openUrl || t.url || t["open-url"], mediaUrl: t.mediaUrl || t["media-url"] }; case "Quantumult X": return { "open-url": t["open-url"] || t.url || t.openUrl, "media-url": t["media-url"] || t.mediaUrl, "update-pasteboard": t["update-pasteboard"] || t.updatePasteboard }; case "Node.js": return }default: return } }; if (!this.isMute) switch (this.getEnv()) { case "Surge": case "Loon": case "Stash": case "Shadowrocket": default: $notification.post(e, s, r, i(a)); break; case "Quantumult X": $notify(e, s, r, i(a)); case "Node.js": }if (!this.isMuteLog) { let t = ["", "==============📣系统通知📣=============="]; t.push(e), s && t.push(s), r && t.push(r), console.log(t.join("\n")), this.logs = this.logs.concat(t) } } log(...t) { t.length > 0 && (this.logs = [...this.logs, ...t]), console.log(t.join(this.logSeparator)) } logErr(t, e) { switch (this.getEnv()) { case "Surge": case "Loon": case "Stash": case "Shadowrocket": case "Quantumult X": default: this.log("", `❗️${this.name}, 错误!`, t); break; case "Node.js": this.log("", `❗️${this.name}, 错误!`, t.stack) } } wait(t) { return new Promise((e => setTimeout(e, t))) } done(t = {}) { const e = ((new Date).getTime() - this.startTime) / 1e3; switch (this.log("", `🔔${this.name}, 结束! 🕛 ${e} 秒`), this.log(), this.getEnv()) { case "Surge": case "Loon": case "Stash": case "Shadowrocket": case "Quantumult X": default: $done(t); break; case "Node.js": process.exit(1) } } }(t, e) }
