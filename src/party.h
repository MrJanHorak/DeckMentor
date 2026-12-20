#pragma once
#include <cmath>
#include <QString>

namespace dm {
struct Countdown {
    QString text;
    bool ending = false;
};

inline Countdown remaining(double duration, double position, double rate, bool loop, bool playing) {
    if (duration <= 0 || rate <= 0 || !std::isfinite(position)) return {"--:--"};
    if (loop) return {"Loop"};
    double seconds = std::ceil(duration * (1.0 - position) / rate);
    if (!std::isfinite(seconds) || seconds > 99999999) return {"--:--"};
    const int left = seconds > 0 ? int(seconds) : 0;
    return {QString("%1:%2").arg(left/60).arg(left%60,2,10,QChar('0')), playing && left<=20};
}

// Mixxx keys.proto uses 1..12 for C through B and 13..24 for their minor keys.
inline QString harmony(int a, int b) {
    if (a<1 || a>24 || b<1 || b>24) return {};
    if (a==b) return "Same key. Try layering melodies.";
    const int distance=(b-a+24)%12;
    if ((a<=12)==(b<=12)) {
        if (distance==5 || distance==7) return "Neighbouring keys. Try a longer blend.";
    } else if (distance==(a<=12?9:3)) {
        return "Relative keys. Listen for shared notes.";
    }
    return "Different keys. Overlap drums before the next melody.";
}

inline QString transition(double outgoing,double incoming) {
    if (!(outgoing>0 && incoming>0)) return "Load the track on a paused deck to check its tempo.";
    const double pulse=std::abs(std::log2(incoming/outgoing));
    if (std::abs(pulse-1)<=std::log2(1.025))
        return "Half/double time. Count two fast beats per slow beat. Leave Sync off.";
    const double shift=100*(outgoing/incoming-1);
    if (std::abs(shift)>6.00001) return "Wide tempo gap. Cut on a downbeat with Sync off.";
    if (std::abs(shift)<.05) return "Match the downbeats and swap bass over eight bars.";
    return QString("Try %1%2% on the incoming deck. Swap bass over eight bars.")
            .arg(shift>0?"+":"").arg(shift,0,'f',1);
}
}
