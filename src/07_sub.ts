import { error, parseSub } from "npm:tiny-ts-parser@^0.1.6";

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
    | { tag: "const"; name: string; init: Term; rest: Term }
    | { tag: "objectNew"; props: ProprtyTerm[] }
    | { tag: "objectGet"; obj: Term; propName: string }
    | {
        tag: "recFunc";
        funcName: string;
        params: Param[];
        retType: Type;
        body: Term;
        rest: Term;
    };

type Type = { tag: "Boolean" } | { tag: "Number" } | {
    tag: "Func";
    params: Param[];
    retType: Type;
} | { tag: "Object"; props: ProprtyType[] };

type Param = { name: string; type: Type };

type ProprtyTerm = { name: string; term: Term };

type ProprtyType = { name: string; type: Type };

type TypeEnv = Record<string, Type>;

function typeEq(ty1: Type, ty2: Type): boolean {
    switch (ty2.tag) {
        case "Boolean":
            return ty1.tag === "Boolean";
        case "Number":
            return ty1.tag === "Number";
        case "Func":
            if (ty1.tag !== "Func") {
                return false;
            }
            if (ty1.params.length !== ty2.params.length) {
                return false;
            }
            for (let i = 0; i < ty1.params.length; i++) {
                if (!typeEq(ty1.params[i].type, ty2.params[i].type)) {
                    return false;
                }
            }
            if (!typeEq(ty1.retType, ty2.retType)) {
                return false;
            }
            return true;
        case "Object":
            if (ty1.tag !== "Object") {
                return false;
            }
            if (ty1.props.length !== ty2.props.length) {
                return false;
            }
            for (const prop2 of ty2.props) {
                const prop1 = ty1.props.find((prop) =>
                    prop.name === prop2.name
                );
                if (!prop1) {
                    return false;
                }
                if (!typeEq(prop1.type, prop2.type)) {
                    return false;
                }
            }
            return true;
    }
}

function subtype(ty1: Type, ty2: Type): boolean {
    switch (ty2.tag) {
        case "Boolean":
            return ty1.tag === "Boolean";
        case "Number":
            return ty2.tag === "Number";
        case "Object":
            if (ty1.tag !== "Object") {
                return false;
            }
            for (const prop2 of ty2.props) {
                const prop1 = ty1.props.find((prop) =>
                    prop.name === prop2.name
                );
                if (!prop1) {
                    return false;
                }
                if (!subtype(prop1.type, prop2.type)) {
                    return false;
                }
            }
            return true;
        case "Func":
            if (ty1.tag !== "Func") {
                return false;
            }
            if (ty1.params.length !== ty2.params.length) {
                return false;
            }
            for (let i = 0; i < ty1.params.length; i++) {
                if (!subtype(ty2.params[i].type, ty1.params[i].type)) {
                    return false;
                }
            }
            if (!subtype(ty1.retType, ty2.retType)) {
                return false;
            }
            return true;
    }
}

function typecheck(t: Term, tyEnv: TypeEnv): Type {
    switch (t.tag) {
        case "true":
            return { tag: "Boolean" };
        case "false":
            return { tag: "Boolean" };
        case "if": {
            const condTy = typecheck(t.cond, tyEnv);
            if (condTy.tag !== "Boolean") {
                error("boolean expected", t);
            }
            const thnTy = typecheck(t.thn, tyEnv);
            const elsTy = typecheck(t.els, tyEnv);
            if (!typeEq(thnTy, elsTy)) {
                error("then and else have different types", t);
            }
            return thnTy;
        }
        case "number":
            return { tag: "Number" };
        case "add": {
            const leftTy = typecheck(t.left, tyEnv);
            if (leftTy.tag !== "Number") {
                error("number expected", t);
            }
            const rightTy = typecheck(t.right, tyEnv);
            if (rightTy.tag !== "Number") {
                error("number expected", t);
            }
            return { tag: "Number" };
        }
        case "var": {
            if (tyEnv[t.name] === undefined) {
                error(`unknown variable: ${t.name}`, t);
            }
            return tyEnv[t.name];
        }
        case "func": {
            const newTyEnv = { ...tyEnv };
            for (const { name, type } of t.params) {
                newTyEnv[name] = type;
            }
            const retType = typecheck(t.body, newTyEnv);
            return { tag: "Func", params: t.params, retType };
        }
        case "call": {
            const funcTy = typecheck(t.func, tyEnv);
            if (funcTy.tag !== "Func") {
                error("function type expected", t);
            }
            if (funcTy.params.length !== t.args.length) {
                error("wrong number of arguments", t);
            }
            for (let i = 0; i < funcTy.params.length; i++) {
                const argTy = typecheck(t.args[i], tyEnv);
                if (!subtype(argTy, funcTy.params[i].type)) {
                    error("parameter type mismatch", t);
                }
            }
            return funcTy.retType;
        }
        case "seq":
            typecheck(t.body, tyEnv);
            return typecheck(t.rest, tyEnv);
        case "const": {
            const ty = typecheck(t.init, tyEnv);
            const newTyEnv = { ...tyEnv, [t.name]: ty };
            return typecheck(t.rest, newTyEnv);
        }
        case "objectNew": {
            const props = t.props.map(({ name, term }) => ({
                name,
                type: typecheck(term, tyEnv),
            }));
            return { tag: "Object", props };
        }
        case "objectGet": {
            const objectTy = typecheck(t.obj, tyEnv);
            if (objectTy.tag !== "Object") {
                error("object type expected", t);
            }
            const prop = objectTy.props.find((prop) =>
                prop.name === t.propName
            );
            if (!prop) {
                error(`unknown property name: ${t.propName}`, t);
            }
            return prop.type;
        }
        case "recFunc": {
            const funcTy: Type = {
                tag: "Func",
                params: t.params,
                retType: t.retType,
            };
            const newTyEnv = { ...tyEnv };
            for (const { name, type } of t.params) {
                newTyEnv[name] = type;
            }
            newTyEnv[t.funcName] = funcTy;
            const retType = typecheck(t.body, newTyEnv);
            if (!typeEq(t.retType, retType)) {
                error("wrong return type", t);
            }
            const newTyEnv2 = { ...tyEnv, [t.funcName]: funcTy };
            return typecheck(t.rest, newTyEnv2);
        }
    }
}

const programOK = `
    const f = (x: {foo: number}) => x.foo;
    const x = {foo: 1, bar: true};
    f(x);
`;
console.log(
    typecheck(
        parseSub(programOK),
        {},
    ),
);

const programNG = `
    type F = () => {foo: number; bar: boolean};
    const f = (x: F) => x().bar;
    const g = () => ({foo: 1});
    f(g);
`;
console.log(
    typecheck(
        parseSub(programNG),
        {},
    ),
);
