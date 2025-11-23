type Term =
    | { tag: "true" }
    | { tag: "false" }
    | {
        tag: "if";
        cond: Term;
        thn: Term;
        els: Term;
    }
    | {
        tag: "number";
        n: number;
    }
    | { tag: "add"; left: Term; right: Term }
    | { tag: "var"; name: string }
    | { tag: "func"; params: Param[]; body: Term }
    | { tag: "call"; func: Term; args: Term[] }
    | { tag: "seq"; body: Term; rest: Term }
    | { tag: "const"; name: string; init: Term; rest: Term };

type Type =
    | { tag: "Boolean" }
    | { tag: "Number" }
    | {
        tag: "Func";
        params: Param[];
        retType: Type;
    }
    | { tag: "TypeAbs"; typeParams: string[]; type: Type }
    | { tag: "TypeVar"; name: string };

type Param = { name: string; type: Type };

function subst(ty: Type, tyVarName: string, repTy: Type): Type {
    switch (ty.tag) {
        case "Boolean":
        case "Number":
            return ty;
        case "Func": {
            const params = ty.params.map(({ name, type }) => {
                return ({ name, type: subst(type, tyVarName, repTy) });
            });
            const retType = subst(ty.retType, tyVarName, repTy);
            return { tag: "Func", params, retType };
        }
        case "TypeVar": {
            return ty.name === tyVarName ? repTy : ty;
        }
        case "TypeAbs": {
            const newType = subst(ty.type, tyVarName, repTy);
            return { tag: "TypeAbs", typeParams: ty.typeParams, type: newType };
        }
    }
}

const ty: Type = {
    tag: "Func",
    params: [{ name: "x", type: { tag: "TypeVar", name: "T" } }],
    retType: { tag: "TypeVar", name: "T" },
};
const tyVarName = "T";
const repTy: Type = { tag: "Number" };
console.log(subst(ty, tyVarName, repTy));
