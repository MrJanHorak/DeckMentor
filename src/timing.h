#pragma once
#include "coach.h"
#include <optional>
#include <algorithm>

namespace dm {
// The native coach only knows the beat origin of verified practice tracks.
// Weight samples by elapsed time and split on recording or deck changes.
struct TimingResult {
    qint64 start=0, elapsed=0, drift=0, offset=0;
    bool sync=false;
    qint64 longest=0, issueAt=0;
    int issue=0; // drill 4 for drift, 7 for offset
    int pattern() const {
        if(drift==offset || std::max(drift,offset)*4<elapsed)return 0;
        return drift>offset?4:7;
    }
    int percent(qint64 ms) const { return elapsed?qRound(100.0*ms/elapsed):0; }
    int score() const { return percent(elapsed-drift-offset); }
    int drill() const {
        if(score()<80) return drift>=offset?4:7;
        return sync?4:6;
    }
};

class TimingTracker {
    TimingResult result;
    int left=-1,right=-1;
    qint64 last=-1;
    bool eligible=false;
    int current=0;
    qint64 streak=0;
  public:
    std::optional<TimingResult> finish() {
        const auto completed=result;
        last=-1;
        result={};
        current=0;streak=0;
        if(!eligible || completed.elapsed<2000)return {};
        return completed;
    }
    std::optional<TimingResult> sample(const Frame& f,qint64 now) {
        if(!f.both() || f.a.practice<0 || f.b.practice<0 ||
           !f.a.inMix || !f.b.inMix || std::abs(f.fade)>.9)return finish();
        std::optional<TimingResult> previous;
        if(last>=0 && (left!=f.a.practice || right!=f.b.practice ||
                       now-last>500 || now<last)) previous=finish();
        if(last<0){
            result.start=last=now;
            left=f.a.practice;
            right=f.b.practice;
            eligible=true;
        }
        const qint64 dt=now-last;
        last=now;
        result.elapsed+=dt;
        result.sync|=f.a.sync || f.b.sync;
        int issue=0;
        if(!(f.a.bpm>0 && f.b.bpm>0) || std::abs(f.a.bpm/f.b.bpm-1)>.08)eligible=false;
        else if(!f.matched()){result.drift+=dt;issue=4;}
        else if(!f.aligned()){result.offset+=dt;issue=7;}
        streak=issue && current==issue?streak+dt:issue?dt:0;
        current=issue;
        if(streak>result.longest){
            result.longest=streak;
            result.issueAt=now-streak;
            result.issue=issue;
        }
        return previous;
    }
};
}
