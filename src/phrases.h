#pragma once
#include <algorithm>
#include <cmath>
#include <vector>
#include <optional>
#include <QString>

namespace dm {
// Store grid times in source seconds. A tempo change changes the playhead
// speed, not these positions. Negative values precede the chosen downbeat.
struct PhraseMap {
    std::vector<double> beats;
    int origin=0;
    bool marked=false;

    int nearest(double seconds) const {
        auto next=std::lower_bound(beats.begin(),beats.end(),seconds);
        if(next==beats.end())return int(beats.size())-1;
        if(next!=beats.begin() && seconds-*(next-1)<=*next-seconds)--next;
        return int(next-beats.begin());
    }
    std::optional<double> checkPoint(int beatsAhead=32) const {
        if(!marked || beatsAhead<=0 || origin<0 ||
                origin+beatsAhead>=int(beats.size()))return {};
        return beats[origin+beatsAhead];
    }
    double count(double seconds) const {
        if(beats.size()<2)return 0;
        const auto after=std::upper_bound(beats.begin(),beats.end(),seconds);
        const int i=std::clamp(int(after-beats.begin())-1,0,int(beats.size())-2);
        return i-origin+(seconds-beats[i])/(beats[i+1]-beats[i]);
    }
};
inline QString phraseText(double beats) {
    if(beats<-.02)return "Before beat one";
    const int whole=std::max(0,int(std::floor(beats+.00001)));
    return QString("P%1   Bar %2/8   Beat %3").arg(whole/32+1).arg(whole/4%8+1).arg(whole%4+1);
}
}
