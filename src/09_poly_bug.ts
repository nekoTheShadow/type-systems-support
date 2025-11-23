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

function typeEqSub(ty1: Type, ty2: Type, map: Record<string, string>): boolean {
    switch (ty2.tag) {
        case "Boolean":
            return ty1.tag === "Boolean";
        case "Number":
            return ty1.tag === "Number";
        case "Func": {
            if (ty1.tag !== "Func") {
                return false;
            }
            if (ty1.params.length !== ty2.params.length) {
                return false;
            }
            for (let i = 0; i < ty1.params.length; i++) {
                if (!typeEqSub(ty1.params[i].type, ty2.params[i].type, map)) {
                    return false;
                }
            }
            if (!typeEqSub(ty1.retType, ty2.retType, map)) {
                return false;
            }
            return true;
        }
        case "TypeVar": {
            if (ty1.tag !== "TypeVar") {
                return false;
            }
            if (map[ty1.name] === undefined) {
                throw new Error(`unknown type variable: ${ty1.name}`);
            }
            return map[ty1.name] === ty2.name;
        }
        case "TypeAbs": {
            if (ty1.tag !== "TypeAbs") {
                return false;
            }
            if (ty1.typeParams.length !== ty2.typeParams.length) {
                return false;
            }
            const newMap = { ...map };
            for (let i = 0; i < ty1.typeParams.length; i++) {
                newMap[ty1.typeParams[i]] = ty2.typeParams[i];
            }
            return typeEqSub(ty1.type, ty2.type, newMap);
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

const ty1: Type = {
    tag: "TypeAbs",
    typeParams: ["A"],
    type: {
        tag: "Func",
        params: [{ name: "x", type: { tag: "TypeVar", name: "A" } }],
        retType: { tag: "TypeVar", name: "A" },
    },
};
const ty2: Type = {
    tag: "TypeAbs",
    typeParams: ["B"],
    type: {
        tag: "Func",
        params: [{ name: "x", type: { tag: "TypeVar", name: "B" } }],
        retType: { tag: "TypeVar", name: "B" },
    },
};
console.log(typeEqSub(ty1, ty2, {}));
