#pragma once
#include <algorithm>
#include <atomic>
#include <mutex>
#include <QRegularExpression>
#include <QString>
#include <QStringList>
#include <cstdlib>

namespace dm {
// The controller thread owns MIDI delivery. The UI polls a copy of this small
// state so no widget or controller pointer crosses the thread boundary.
struct SbRange {
    int step=0, low=128, high=-1, last=-1;
    int kind() const {return step?1+(step-1)%6:0;}
    int deck() const {return step>6?1:0;}
    void sample(int status,int key,int v){
        if(step>=13 || v<0 || v>127)return;
        const int d=deck(), k=kind();
        const int channels[]={182,176+d,182,176+d,176+d,144+d,144+d};
        const int controls[]={31,0,23+d,15,19,11,84};
        if(status!=channels[k] || key!=controls[k] || (k>=5 && !v))return;
        last=v;
        low=std::min(low,v);
        high=std::max(high,v);
        if(k>=5 || (low<=4 && high>=123 && (k==4?v<=4:std::abs(v-64)<=3))){
            ++step;
            low=128;high=last=-1;
        }
    }
    QString prompt() const {
        if(step==13)return "13/13 received · Restore all controls to match the screen, then end the check.";
        const char* labels[]={"Crossfader","Tempo","Filter","LOW","Channel fader","Play","Headphone cue"};
        const auto action=kind()>=5?"Press once.":low>4 || high<123?"Sweep to both ends.":
                kind()==4?"Return to the bottom.":"Return to centre.";
        return QString("%1 / 13   ·   %2%3\n%4").arg(step+1)
                .arg(!step?"":deck()?"B · ":"A · ").arg(labels[kind()]).arg(action);
    }
};

class SbCheck {
    std::atomic<bool> active{false};
    std::mutex mutex;
    SbRange range;
    QString source;
  public:
    static bool original(const QString& name){
        static const QRegularExpression sb(R"(\bDDJ[- ]?SB\b)",QRegularExpression::CaseInsensitiveOption);
        return name.contains(sb);
    }
    void enable(bool on){
        std::lock_guard guard(mutex);
        source.clear();
        range={};
        active=on;
    }
    bool intercept(const QString& name,int status,int key,int value){
        if(!active || !original(name))return false;
        std::lock_guard guard(mutex);
        if(!active)return false;
        if(source.isEmpty())source=name;
        if(source==name)range.sample(status,key,value);
        return true;
    }
    SbRange read(){
        std::lock_guard guard(mutex);
        return range;
    }
    void checkConnection(const QStringList& inputs){
        std::lock_guard guard(mutex);
        if(!source.isEmpty() && !inputs.contains(source)){
            source.clear();
            range={};
        }
    }
};
inline SbCheck sbCheck;
}
