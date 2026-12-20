#pragma once
#include <cmath>
#include <QString>

namespace dm {
struct Deck {
    bool grid=false, marked=false;
    double beats=0;
    bool inMix = false, play = false, sync = false, pfl = false, loop = false;
    double bass = 1, bpm = 0, phase = 0, position = 0;
    double duration = 0, rate = 1;
    int practice = -1, key = 0;
    QString name, path;
};

struct Frame {
    Deck a, b;
    double fade = 0;
    bool peak = false, audible = false, recording = false;
    bool both() const { return a.play && b.play; }
    bool matched() const {
        return both() && a.bpm > 0 && b.bpm > 0 && std::abs(a.bpm-b.bpm) <= .25;
    }
    double gap() const { return std::abs(std::remainder(a.phase-b.phase, 1.0)); }
    bool aligned() const {
        return matched() && a.practice >= 0 && b.practice >= 0 && gap() < .09;
    }
    double boundary() const { return std::remainder(a.position*128,32.0); }
};

struct Judge {
    double held = 0;
    bool missed = false, started = false;
    bool pass(const QString& rule, const Frame& f, const Frame& prev, double dt) {
        if (rule.startsWith("open")) {
            const bool half=rule.startsWith("openHalf");
            const bool pair=f.a.practice==(half?3:2) && f.b.practice==(half?5:4);
            const bool manual=pair && !f.a.sync && !f.b.sync && !f.a.loop && !f.b.loop;
            if(!manual){started=false;held=0;return false;}
            if(rule.endsWith("Pair"))return !f.a.play && !f.b.play && f.fade<-.9 &&
                    f.a.position<.001 && f.b.position<.001 &&
                    std::abs(f.a.rate-1)<.001 && std::abs(f.b.rate-1)<.001;
            if(rule.endsWith("Start"))return f.a.play && !f.b.play && f.fade<-.9;
            if(rule.endsWith("Launch")){
                if(!f.b.play)missed=false;
                if(!f.b.play || prev.b.play)return false;
                missed=!(f.a.play && f.fade<-.9 && f.a.position*128>=31.58 &&
                        std::abs(f.boundary())<=.42 && f.b.position*128<=.42);
                return !missed;
            }
            if(rule.endsWith("Blend"))return f.both() && std::abs(f.fade)<.12;
            if(rule.endsWith("Finish"))return f.both() && f.fade>.9;
            if(rule.endsWith("Cut")){
                if(!f.b.play){started=false;held=0;missed=false;return false;}
                if(!prev.b.play){
                    started=f.a.play && f.fade<-.9 && f.a.position*128>=31.58 &&
                            std::abs(f.boundary())<=.42 && f.b.position*128<=.42;
                    missed=!started;held=0;
                }
                if(started){
                    held+=dt;
                    if(held>60./128.){started=false;missed=true;return false;}
                    if(f.fade>.9 && f.both())return true;
                }
            }
            return false;
        }
        if (rule.startsWith("own")) {
            const auto& a=f.a;
            const auto& b=f.b;
            const bool pair=a.practice<0 && b.practice<0 && !a.path.isEmpty() &&
                    !b.path.isEmpty() && a.path!=b.path && a.grid && b.grid && a.marked && b.marked;
            const bool manual=pair && !a.sync && !b.sync && !a.loop && !b.loop;
            const bool ready=manual && f.fade<-.9 && !b.play && std::abs(b.beats)<.1;
            if (rule=="ownGrid") return pair && !a.play && !b.play;
            if (rule=="ownCue") return ready && !a.play && std::abs(a.beats)<.1;
            if (rule=="ownTempo") return ready && a.play && a.bpm>0 && b.bpm>0 &&
                    std::abs(a.bpm-b.bpm)<=.25;
            if (rule=="ownLaunch") {
                if (!b.play) missed=false;
                if (!b.play || prev.b.play) return false;
                missed=!(manual && f.matched() && f.fade<-.9 && a.beats>=31.58 &&
                        std::abs(std::remainder(a.beats,32.))<=.42 && std::abs(b.beats)<=.42);
                return !missed;
            }
            if (rule=="ownHold") {
                const bool good=manual && f.matched() && std::abs(f.fade)<.12 &&
                        std::abs(std::remainder(a.beats-b.beats,1.))<.09;
                held=good && dt<=.4 ? held+dt : 0;
                return held>=4;
            }
            if (rule=="ownFinish") return manual && f.both() && f.fade>.9;
        }
        if (rule=="left") return f.fade < -.9;
        if (rule=="middle") return f.both() && std::abs(f.fade) < .12;
        if (rule=="right") return f.both() && f.fade > .9;
        if (rule=="playA") return f.a.play;
        if (rule=="playB") return f.both();
        if (rule=="pflB") return f.b.pfl;
        if (rule=="syncB") return f.a.play && f.b.sync;
        if (rule=="lowB") return f.b.bass < .16;
        if (rule=="lowA") return f.both() && f.a.bass < .16;
        if (rule=="bassB") return f.both() && std::abs(f.b.bass-1)<.15;
        if (rule=="both") return f.both() && std::abs(f.fade)<.12;
        if (rule=="manual") return f.both() && !f.a.sync && !f.b.sync;
        if (rule=="tempo") return f.matched() && !f.a.sync && !f.b.sync;
        if (rule=="loop") return f.a.loop && f.a.play;
        if (rule=="record") return f.recording;
        if (rule=="stop") return !f.recording;
        if (rule=="phrase") {
            if (!f.b.play) missed=false;
            if (f.both() && !prev.b.play && f.a.practice>=0) {
                missed = std::abs(f.boundary())>.42;
                return !missed;
            }
        }
        if (rule=="count") {
            held = f.a.play ? held + dt*f.a.bpm/60 : 0;
            return held >= 8;
        }
        if (rule=="align" || rule=="clean") {
            const bool good = rule=="align" ? f.aligned() :
                    f.both() && f.audible && !f.peak && std::abs(f.fade)<.12;
            held = good && dt<=.4 ? held+dt : 0;
            return held >= (rule=="align" ? 4 : 8);
        }
        return false;
    }
};
}
