#pragma once
#include <QVector>
#include <QString>

namespace dm {
struct SessionPlan {
    int exercise=-1;
    QString reason;
};
// Existing course IDs stay stable. Finish the first four foundations before
// prioritising recurring timing trouble. Scores do not prove listening skill.
inline SessionPlan sessionPlan(const QVector<bool>& completed, int drift, int offset) {
    for(int i=0;i<completed.size() && i<4;++i)
        if(!completed[i])return {i,"Build your foundations with the first unfinished lesson."};
    if(drift>=3)return {4,"Three recent blends had tempo drift. Match speeds and listen for movement."};
    if(offset>=3)return {7,"Three recent blends had beat offsets. Practise a small correction."};
    for(int i=0;i<completed.size();++i)
        if(!completed[i])return {i,"Continue with your first unfinished exercise."};
    if(completed.size()>6)return {6,"You have tried every exercise. Practise a phrase launch again."};
    return {-1,"Choose an exercise to practise."};
}
}
